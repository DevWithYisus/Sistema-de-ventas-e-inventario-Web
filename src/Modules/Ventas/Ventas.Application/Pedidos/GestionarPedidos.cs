using Catalogo.Contracts;
using Core.Application.Abstractions;
using Core.Application.Common;
using Core.Application.Messaging;
using Core.Application.Results;
using Core.Domain;
using Core.Domain.Seguridad;
using Inventario.Contracts;
using Ventas.Application.Abstracciones;
using Ventas.Application.Registro;
using Ventas.Domain;

namespace Ventas.Application.Pedidos;

// ---------- Cambios sobre un pedido ----------

/// <param name="Motivo">Obligatorio al cancelar.</param>
/// <param name="GuardarCliente">Al confirmar: registra a la persona como cliente y le vincula el pedido.</param>
public sealed record CambiarEstadoPedidoCommand(
    Guid Id, EstadoPedido Estado, string? Motivo = null, bool GuardarCliente = false) : ICommand<Guid>;

/// <param name="ClienteId">null = desvincular.</param>
public sealed record VincularClientePedidoCommand(Guid Id, Guid? ClienteId) : ICommand<Guid>;

/// <summary>Pasa el celular del pedido a la ficha del cliente vinculado.</summary>
public sealed record ActualizarCelularDesdePedidoCommand(Guid Id) : ICommand<Guid>;

/// <param name="Valor">0 = gratis.</param>
public sealed record DefinirDomicilioCommand(Guid Id, decimal Valor) : ICommand<Guid>;

/// <param name="Cantidad">0 quita la línea.</param>
public sealed record CambiarCantidadPedidoCommand(Guid Id, Guid DetalleId, int Cantidad) : ICommand<Guid>;

internal sealed class CambiarPedidoHandler(
    IPedidosRepositorio pedidos,
    IClientesRepositorio clientes,
    IConfiguracionVentasRepositorio configuraciones,
    ICurrentUser usuario,
    IVentasUnitOfWork unitOfWork)
    : ICommandHandler<CambiarEstadoPedidoCommand, Guid>,
      ICommandHandler<VincularClientePedidoCommand, Guid>,
      ICommandHandler<ActualizarCelularDesdePedidoCommand, Guid>,
      ICommandHandler<DefinirDomicilioCommand, Guid>,
      ICommandHandler<CambiarCantidadPedidoCommand, Guid>
{
    public Task<Result<Guid>> HandleAsync(CambiarEstadoPedidoCommand command, CancellationToken ct)
        => ModificarAsync(command.Id, async pedido =>
        {
            if (command is { Estado: EstadoPedido.Confirmado, GuardarCliente: true } && pedido.ClienteId is null)
                await RegistrarClienteAsync(pedido, ct);

            switch (command.Estado)
            {
                case EstadoPedido.Confirmado: pedido.Confirmar(); break;
                case EstadoPedido.EnCamino: pedido.Despachar(); break;
                case EstadoPedido.Entregado: pedido.Entregar(); break;
                case EstadoPedido.Cancelado: pedido.Cancelar(command.Motivo); break;
                default: throw new DomainException("pedido.estado_invalido", "Un pedido no puede volver a ese estado.");
            }
        }, ct);

    public Task<Result<Guid>> HandleAsync(VincularClientePedidoCommand command, CancellationToken ct)
        => ModificarAsync(command.Id, async pedido =>
        {
            if (command.ClienteId is { } id && await clientes.ObtenerSinBloquearAsync(id, ct) is not { Activo: true, EsGeneral: false })
                throw new DomainException("cliente.no_encontrado", "Ese cliente no existe o está inactivo.");

            pedido.VincularCliente(command.ClienteId);
        }, ct);

    public Task<Result<Guid>> HandleAsync(ActualizarCelularDesdePedidoCommand command, CancellationToken ct)
        => ModificarAsync(command.Id, async pedido =>
        {
            if (!usuario.TienePermiso(Permisos.ClientesEscribir))
                throw new DomainException("cliente.sin_permiso", "No tienes permiso para modificar clientes.");

            if (pedido.ClienteId is not { } id || await clientes.ObtenerParaActualizarAsync(id, ct) is not { } cliente)
                throw new DomainException("pedido.sin_cliente", "Vincula primero el pedido a un cliente.");

            if (cliente.Telefono == pedido.Celular) return;

            if (await clientes.ObtenerNombrePorCelularAsync(pedido.Celular, ct) is { } dueno)
                throw new DomainException("cliente.celular_duplicado", $"Ese celular ya es del cliente '{dueno}'.");

            cliente.CambiarCelular(pedido.Celular);
        }, ct);

    public Task<Result<Guid>> HandleAsync(DefinirDomicilioCommand command, CancellationToken ct)
        => ModificarAsync(command.Id, pedido => pedido.DefinirDomicilio(command.Valor), ct);

    public async Task<Result<Guid>> HandleAsync(CambiarCantidadPedidoCommand command, CancellationToken ct)
    {
        var gratisSobre = (await configuraciones.ObtenerAsync(ct))?.DomicilioGratisSobre;
        return await ModificarAsync(command.Id,
            pedido => pedido.CambiarCantidad(command.DetalleId, command.Cantidad, gratisSobre), ct);
    }

    /// <summary>Se guarda en la misma transacción: si el pedido no se puede confirmar, tampoco queda el cliente.</summary>
    private async Task RegistrarClienteAsync(Pedido pedido, CancellationToken ct)
    {
        if (!usuario.TienePermiso(Permisos.ClientesEscribir))
            throw new DomainException("cliente.sin_permiso", "No tienes permiso para registrar clientes. Desmarca esa opción.");

        if (await clientes.ObtenerNombrePorCelularAsync(pedido.Celular, ct) is { } dueno)
            throw new DomainException("cliente.celular_duplicado",
                $"Ese celular ya es del cliente '{dueno}'. Vincúlalo en vez de crear otro.");

        var complemento = string.Join(", ", new[] { pedido.Complemento, pedido.Barrio, pedido.Ciudad }.Where(t => t is not null));
        var cliente = Cliente.Crear(
            pedido.ClienteNombre, documento: null, pedido.Celular, pedido.Direccion,
            complemento.Length > 200 ? complemento[..200] : complemento, email: null, notas: null);

        clientes.Agregar(cliente);
        pedido.VincularCliente(cliente.Id);
    }

    private Task<Result<Guid>> ModificarAsync(Guid id, Action<Pedido> cambio, CancellationToken ct)
        => ModificarAsync(id, pedido =>
        {
            cambio(pedido);
            return Task.CompletedTask;
        }, ct);

    /// <summary>Con el pedido bloqueado: dos personas atendiendo el mismo pedido se turnan.</summary>
    private async Task<Result<Guid>> ModificarAsync(Guid id, Func<Pedido, Task> cambio, CancellationToken ct)
    {
        await using var transaccion = await unitOfWork.IniciarTransaccionAsync(ct);

        var pedido = await pedidos.ObtenerParaActualizarAsync(id, ct);
        if (pedido is null)
            return Error.NotFound("pedido.no_encontrado", "El pedido no existe.");

        try
        {
            await cambio(pedido);
        }
        catch (DomainException ex)
        {
            return Error.Conflict(ex.Code, ex.Message);
        }

        await unitOfWork.SaveChangesAsync(ct);
        await transaccion.ConfirmarAsync(ct);
        return pedido.Id;
    }
}

// ---------- Cobrar: convierte el pedido en venta ----------
public sealed record CobrarPedidoCommand(Guid Id, Guid AlmacenId, IReadOnlyList<PagoVenta> Pagos) : ICommand<VentaRegistradaDto>;

internal sealed class CobrarPedidoHandler(IPedidosRepositorio pedidos, RegistradorDeVentas registrador)
    : ICommandHandler<CobrarPedidoCommand, VentaRegistradaDto>
{
    public async Task<Result<VentaRegistradaDto>> HandleAsync(CobrarPedidoCommand command, CancellationToken ct)
    {
        var pedido = await pedidos.ObtenerSinBloquearAsync(command.Id, ct);
        if (pedido is null)
            return Error.NotFound("pedido.no_encontrado", "El pedido no existe.");

        try
        {
            pedido.ExigirCobrable();   // se vuelve a verificar con el pedido bloqueado, al guardar
        }
        catch (DomainException ex)
        {
            return Error.Conflict(ex.Code, ex.Message);
        }

        var venta = new VenderCommand(
            command.AlmacenId,
            pedido.Detalles.Select(d => new LineaVenta(d.VarianteId, d.Cantidad, d.PrecioUnitario)).ToList(),
            command.Pagos,
            ClienteNombre: pedido.ClienteNombre,
            Observacion: $"Pedido {pedido.Numero}",
            ClienteId: pedido.ClienteId);

        return await registrador.RegistrarAsync(venta, new PedidoACobrar(pedido.Id, pedido.Domicilio!.Value), ct);
    }
}

// ---------- Consultas ----------

/// <param name="SoloPendientes">Sin entregar ni cancelar.</param>
public sealed record ListarPedidosQuery(
    EstadoPedido? Estado, bool SoloPendientes, string? Busqueda, int Pagina = 1, int TamanoPagina = 20)
    : IQuery<PaginaDto<PedidoResumenDto>>;

/// <summary>Cuántos pedidos nuevos faltan por atender (aviso del menú).</summary>
public sealed record ContarPedidosNuevosQuery : IQuery<int>;

public sealed record ObtenerPedidoQuery(Guid Id) : IQuery<PedidoDto>;

internal sealed class ConsultasDePedidosHandler(
    IPedidosConsultas consultas, IClientesConsultas clientes, ICatalogoApi catalogo, IInventarioApi inventario)
    : IQueryHandler<ListarPedidosQuery, PaginaDto<PedidoResumenDto>>,
      IQueryHandler<ContarPedidosNuevosQuery, int>,
      IQueryHandler<ObtenerPedidoQuery, PedidoDto>
{
    public async Task<Result<PaginaDto<PedidoResumenDto>>> HandleAsync(ListarPedidosQuery query, CancellationToken ct)
        => await consultas.ListarAsync(
            query.Estado, query.SoloPendientes, query.Busqueda,
            Math.Max(1, query.Pagina), Math.Clamp(query.TamanoPagina, 1, 100), ct);

    public async Task<Result<int>> HandleAsync(ContarPedidosNuevosQuery query, CancellationToken ct)
        => await consultas.ContarNuevosAsync(ct);

    public async Task<Result<PedidoDto>> HandleAsync(ObtenerPedidoQuery query, CancellationToken ct)
    {
        var pedido = await consultas.ObtenerAsync(query.Id, ct);
        if (pedido is null)
            return Error.NotFound("pedido.no_encontrado", "El pedido no existe.");

        var vinculado = pedido.ClienteId is { } clienteId ? await clientes.ObtenerResumenAsync(clienteId, ct) : null;

        // El stock actual y las sugerencias solo interesan mientras falte cobrar
        if (pedido.VentaId is not null || pedido.Estado is EstadoPedido.Cancelado)
            return pedido with { Clientes = new ClientesDelPedido(vinculado, [], []) };

        IReadOnlyList<ClienteResumenDto> coincidencias =
            vinculado is null ? await clientes.BuscarPorCelularAsync(pedido.Celular, ct) : [];
        IReadOnlyList<ClienteResumenDto> mismoNombre =
            vinculado is null && coincidencias.Count == 0 ? await clientes.BuscarPorNombreAsync(pedido.ClienteNombre, ct) : [];

        var variantes = await catalogo.ObtenerVariantesAsync(pedido.Lineas.Select(l => l.VarianteId).ToList(), ct);
        var ids = variantes.Values.Where(v => v.ManejaInventario).Select(v => v.VarianteId).ToList();
        var stock = await inventario.ObtenerDisponibleAsync(ids, null, ct);

        return pedido with
        {
            Clientes = new ClientesDelPedido(vinculado, coincidencias, mismoNombre),
            Lineas = pedido.Lineas
                .Select(l => ids.Contains(l.VarianteId) ? l with { Disponible = stock.GetValueOrDefault(l.VarianteId) } : l)
                .ToList()
        };
    }
}
