using Core.Application.Messaging;
using Core.Application.Results;
using Core.Application.Validation;
using Core.Domain;
using FluentValidation;
using Inventario.Contracts;
using Microsoft.Extensions.Logging;
using Ventas.Application.Abstracciones;
using Ventas.Application.Caja;
using Ventas.Domain;

namespace Ventas.Application.Registro;

public sealed record AnularVentaCommand(Guid VentaId, string Motivo) : ICommand<Guid>;

public sealed class AnularVentaValidator : AbstractValidator<AnularVentaCommand>
{
    public AnularVentaValidator()
    {
        RuleFor(x => x.VentaId).NotEmpty();
        RuleFor(x => x.Motivo).NotEmpty().WithMessage("Indica el motivo de la anulación.").MaximumLength(250);
    }
}

/// <summary>
/// Anula una venta: devuelve su mercancía al almacén, le quita al cliente la deuda de esa venta,
/// los puntos que ganó y le devuelve los que redimió. La venta y el cliente se bloquean mientras se procesa,
/// así dos anulaciones simultáneas no devuelven nada dos veces.
/// Si la venta salió de un pedido de la tienda, el pedido queda otra vez por cobrar.
/// </summary>
internal sealed class AnularVentaHandler(
    IVentasRepositorio repositorio,
    IPedidosRepositorio pedidos,
    IClientesRepositorio clientes,
    ICajaRepositorio cajas,
    IVentasUnitOfWork unitOfWork,
    IInventarioApi inventario,
    TimeProvider reloj,
    ILogger<AnularVentaHandler> logger,
    IValidator<AnularVentaCommand> validador) : ICommandHandler<AnularVentaCommand, Guid>
{
    public async Task<Result<Guid>> HandleAsync(AnularVentaCommand command, CancellationToken ct)
    {
        var validacion = await validador.ValidateAsync(command, ct);
        if (!validacion.IsValid)
            return Error.Validation("anulacion.invalida", validacion.ComoMensaje());

        await using var transaccion = await unitOfWork.IniciarTransaccionAsync(ct);

        var venta = await repositorio.ObtenerParaAnularAsync(command.VentaId, ct);
        if (venta is null)
            return Error.NotFound("venta.no_encontrada", "La venta no existe.");

        if (venta.Estado != EstadoVenta.Completada)
            return Error.Conflict("venta.no_anulable", "La venta ya está anulada o no está completada.");

        var motivo = command.Motivo.Trim();
        var ahora = reloj.GetUtcNow();

        // Primero el cliente: si la deuda ya se abonó, no se puede anular y no hay que tocar el inventario
        var credito = venta.PagadoACredito;
        if (venta.ClienteId is { } clienteId && (credito > 0 || venta.PuntosGanados > 0 || venta.PuntosRedimidos > 0))
        {
            var cliente = await clientes.ObtenerParaActualizarAsync(clienteId, ct);
            if (cliente is null)
                return Error.NotFound("cliente.no_encontrado", "El cliente de la venta no existe.");

            try
            {
                cliente.RevertirCredito(credito);
                cliente.RevertirPuntos(venta.PuntosGanados, venta.PuntosRedimidos);
            }
            catch (DomainException ex)
            {
                return Error.Conflict(ex.Code, ex.Message);
            }

            clientes.Agregar(MovimientoCliente.Registrar(
                cliente, TipoMovimientoCliente.AnulacionVenta, venta.Numero!, ahora,
                deuda: -credito,
                puntos: venta.PuntosRedimidos - venta.PuntosGanados,
                ventaId: venta.Id));
        }

        // El efectivo se le devuelve al cliente desde la caja abierta ahora (puede ser otro turno)
        if (venta.PagadoEnEfectivo > 0)
        {
            try
            {
                var sesion = await cajas.ExigirAsync(exclusivo: false, ct);
                cajas.Agregar(MovimientoCaja.Registrar(
                    sesion, TipoMovimientoCaja.AnulacionVenta, -venta.PagadoEnEfectivo, ahora,
                    venta.Numero, venta.Id, $"Anulación: {motivo}"));
            }
            catch (DomainException ex)
            {
                return Error.Conflict(ex.Code, ex.Message);
            }
        }

        (await pedidos.ObtenerPorVentaAsync(venta.Id, ct))?.RevertirCobro();

        Guid? movimientoId = null;
        var lineas = LineasDeInventario.De(venta);

        if (lineas.Count > 0)
        {
            var devolucion = await inventario.RegistrarDevolucionDeVentaAsync(venta.AlmacenId, venta.Id, lineas, motivo, ct);
            if (devolucion.IsFailure)
                return devolucion.Error;

            movimientoId = devolucion.Value.MovimientoId;
        }

        try
        {
            venta.Anular(motivo, movimientoId, ahora);
            await unitOfWork.SaveChangesAsync(ct);
            await transaccion.ConfirmarAsync(ct);
        }
        catch (Exception ex) when (movimientoId is not null)
        {
            logger.LogCritical(ex,
                "El inventario de la venta {VentaId} ya fue devuelto pero la venta no se pudo marcar como anulada. Requiere revisión manual.",
                venta.Id);
            throw;
        }

        return venta.Id;
    }
}
