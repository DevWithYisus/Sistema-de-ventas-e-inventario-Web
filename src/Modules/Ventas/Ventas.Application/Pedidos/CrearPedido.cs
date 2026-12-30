using Catalogo.Contracts;
using Core.Application.Messaging;
using Core.Application.Results;
using Core.Application.Validation;
using Core.Domain;
using FluentValidation;
using Inventario.Contracts;
using Ventas.Application.Abstracciones;
using Ventas.Application.Configuracion;
using Ventas.Application.Tienda;
using Ventas.Domain;

namespace Ventas.Application.Pedidos;

public sealed record LineaPedido(Guid VarianteId, int Cantidad);

/// <summary>Lo envía el público: no se confía en ningún precio que venga de aquí.</summary>
/// <param name="ClaveUnica">Generada por la tienda; repetir la misma devuelve el pedido ya creado.</param>
/// <param name="SubtotalEsperado">Lo que vio el cliente. Si ya no coincide se rechaza, para que revise los precios nuevos.</param>
public sealed record CrearPedidoCommand(
    Guid ClaveUnica,
    string Nombre,
    string Celular,
    string Ciudad,
    string Direccion,
    string Barrio,
    MetodoPago FormaPago,
    bool AutorizaDatos,
    decimal SubtotalEsperado,
    IReadOnlyList<LineaPedido> Lineas,
    string? Complemento = null,
    string? Observacion = null) : ICommand<PedidoCreadoDto>;

/// <param name="Domicilio">null = por confirmar.</param>
public sealed record PedidoCreadoDto(string Numero, decimal Subtotal, decimal? Domicilio, decimal Total);

public sealed class CrearPedidoValidator : AbstractValidator<CrearPedidoCommand>
{
    public CrearPedidoValidator()
    {
        RuleFor(x => x.ClaveUnica).NotEmpty();
        RuleFor(x => x.Nombre).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Celular).Must(c => Domain.Celular.Normalizar(c) is not null)
            .WithMessage("Escribe un celular colombiano de 10 dígitos que empiece por 3.");
        RuleFor(x => x.Ciudad).NotEmpty();
        RuleFor(x => x.Direccion).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Complemento).MaximumLength(200);
        RuleFor(x => x.Barrio).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Observacion).MaximumLength(500);
        RuleFor(x => x.AutorizaDatos).Equal(true)
            .WithMessage("Para hacer el pedido debes autorizar el tratamiento de tus datos.");
        RuleFor(x => x.Lineas)
            .NotEmpty().WithMessage("El carrito está vacío.")
            .Must(l => l is null || l.Count <= 40).WithMessage("Un pedido admite máximo 40 productos distintos.")
            .Must(l => l is null || l.Select(x => x.VarianteId).Distinct().Count() == l.Count).WithMessage("Hay productos repetidos.");
        RuleForEach(x => x.Lineas).ChildRules(l =>
            l.RuleFor(x => x.Cantidad).InclusiveBetween(1, Pedido.CantidadMaximaPorLinea));
    }
}

internal sealed class CrearPedidoHandler(
    IPedidosRepositorio pedidos,
    IVentasRepositorio ventas,
    IConfiguracionVentasRepositorio configuraciones,
    IVentasUnitOfWork unitOfWork,
    ICatalogoApi catalogo,
    IInventarioApi inventario,
    TimeProvider reloj,
    IValidator<CrearPedidoCommand> validador) : ICommandHandler<CrearPedidoCommand, PedidoCreadoDto>
{
    private const string ClaveConsecutivo = "PED";

    public async Task<Result<PedidoCreadoDto>> HandleAsync(CrearPedidoCommand command, CancellationToken ct)
    {
        var validacion = await validador.ValidateAsync(command, ct);
        if (!validacion.IsValid)
            return Error.Validation("pedido.invalido", validacion.ComoMensaje());

        if (await pedidos.ObtenerPorClaveAsync(command.ClaveUnica, ct) is { } existente)
            return ADto(existente);

        // Solo lo publicado en la tienda: con el id de un producto oculto no se puede pedir
        var ids = command.Lineas.Select(l => l.VarianteId).ToList();
        var productos = (await catalogo.ObtenerProductosDeTiendaAsync(ids, ct))
            .SelectMany(p => p.Variantes.Select(v => (Producto: p, Variante: v)))
            .ToDictionary(x => x.Variante.VarianteId);
        var variantes = await catalogo.ObtenerVariantesAsync(ids, ct);

        if (ids.Any(id => !productos.ContainsKey(id) || !variantes.ContainsKey(id)))
            return Error.Conflict("pedido.producto_no_disponible",
                "Un producto de tu carrito ya no está en la tienda. Revisa el carrito e inténtalo de nuevo.");

        var conStock = ids.Where(id => Disponibilidad.DependeDelStock(productos[id].Producto)).ToList();
        var disponible = await inventario.ObtenerDisponibleAsync(conStock, null, ct);
        var agotada = command.Lineas.FirstOrDefault(l =>
            conStock.Contains(l.VarianteId) && disponible.GetValueOrDefault(l.VarianteId) < l.Cantidad);
        if (agotada is not null)
            return Error.Conflict("pedido.sin_stock",
                $"No tenemos {agotada.Cantidad} unidades de '{variantes[agotada.VarianteId].Nombre}'. Baja la cantidad o quítalo del carrito.");

        var gratisSobre = (await configuraciones.ObtenerAsync(ct))?.DomicilioGratisSobre;

        try
        {
            await using var transaccion = await unitOfWork.IniciarTransaccionAsync(ct);

            var pedido = Pedido.Crear(
                await ventas.SiguienteNumeroAsync(ClaveConsecutivo, ct), command.ClaveUnica, reloj.GetUtcNow(),
                new DatosDeEntrega(command.Nombre, command.Celular, command.Ciudad, command.Direccion,
                    command.Complemento, command.Barrio, command.Observacion),
                command.FormaPago);

            foreach (var linea in command.Lineas)
            {
                var info = variantes[linea.VarianteId];
                pedido.AgregarLinea(linea.VarianteId, info.Sku, info.Nombre, linea.Cantidad,
                    productos[linea.VarianteId].Variante.Precio, gratisSobre);
            }

            if (pedido.Subtotal != command.SubtotalEsperado)
                return Error.Conflict("pedido.precio_cambio",
                    "Algunos precios cambiaron mientras comprabas. Revisa el carrito y confirma de nuevo.");

            pedidos.Agregar(pedido);
            await unitOfWork.SaveChangesAsync(ct);
            await transaccion.ConfirmarAsync(ct);

            return ADto(pedido);
        }
        catch (DomainException ex)
        {
            return Error.Validation(ex.Code, ex.Message);
        }
    }

    private static PedidoCreadoDto ADto(Pedido p) => new(p.Numero, p.Subtotal, p.Domicilio, p.Total);
}
