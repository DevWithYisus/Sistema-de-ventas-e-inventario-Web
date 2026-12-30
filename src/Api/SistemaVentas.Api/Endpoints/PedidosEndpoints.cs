using Core.Application.Common;
using Core.Application.Messaging;
using Core.Domain.Seguridad;
using SistemaVentas.Api.Http;
using Ventas.Application;
using Ventas.Application.Abstracciones;
using Ventas.Application.Pedidos;
using Ventas.Application.Registro;
using Ventas.Domain;

namespace SistemaVentas.Api.Endpoints;

public sealed record CambiarEstadoPedidoRequest(EstadoPedido Estado, string? Motivo = null, bool GuardarCliente = false);
public sealed record VincularClienteRequest(Guid? ClienteId);
public sealed record DefinirDomicilioRequest(decimal Valor);
public sealed record CambiarCantidadPedidoRequest(int Cantidad);
public sealed record CobrarPedidoRequest(Guid AlmacenId, IReadOnlyList<PagoVenta> Pagos);

/// <summary>Pedidos de la tienda en línea, vistos por el negocio. Los crea el público en TiendaEndpoints.</summary>
public static class PedidosEndpoints
{
    public static IEndpointRouteBuilder MapPedidosEndpoints(this IEndpointRouteBuilder app)
    {
        var grupo = app.MapGroup("/api/pedidos").WithTags("Pedidos").RequireAuthorization(Permisos.PedidosGestionar);

        // ?estado=Nuevo&pendientes=true&busqueda=PED-000012|nombre|celular&pagina=1
        grupo.MapGet("/", async (
                EstadoPedido? estado, bool? pendientes, string? busqueda, int? pagina, int? tamanoPagina,
                IQueryHandler<ListarPedidosQuery, PaginaDto<PedidoResumenDto>> handler, CancellationToken ct) =>
                (await handler.HandleAsync(
                    new ListarPedidosQuery(estado, pendientes ?? false, busqueda, pagina ?? 1, tamanoPagina ?? 20), ct)).ToHttp());

        grupo.MapGet("/nuevos", async (IQueryHandler<ContarPedidosNuevosQuery, int> handler, CancellationToken ct) =>
                (await handler.HandleAsync(new ContarPedidosNuevosQuery(), ct)).ToHttp());

        grupo.MapGet("/{id:guid}", async (Guid id, IQueryHandler<ObtenerPedidoQuery, PedidoDto> handler, CancellationToken ct) =>
                (await handler.HandleAsync(new ObtenerPedidoQuery(id), ct)).ToHttp());

        grupo.MapPut("/{id:guid}/estado", async (
                Guid id, CambiarEstadoPedidoRequest s,
                ICommandHandler<CambiarEstadoPedidoCommand, Guid> handler, CancellationToken ct) =>
                (await handler.HandleAsync(new CambiarEstadoPedidoCommand(id, s.Estado, s.Motivo, s.GuardarCliente), ct)).ToHttp());

        grupo.MapPut("/{id:guid}/cliente", async (
                Guid id, VincularClienteRequest s,
                ICommandHandler<VincularClientePedidoCommand, Guid> handler, CancellationToken ct) =>
                (await handler.HandleAsync(new VincularClientePedidoCommand(id, s.ClienteId), ct)).ToHttp());

        grupo.MapPut("/{id:guid}/cliente/celular", async (
                Guid id, ICommandHandler<ActualizarCelularDesdePedidoCommand, Guid> handler, CancellationToken ct) =>
                (await handler.HandleAsync(new ActualizarCelularDesdePedidoCommand(id), ct)).ToHttp())
            .RequireAuthorization(Permisos.ClientesEscribir);

        grupo.MapPut("/{id:guid}/domicilio", async (
                Guid id, DefinirDomicilioRequest s,
                ICommandHandler<DefinirDomicilioCommand, Guid> handler, CancellationToken ct) =>
                (await handler.HandleAsync(new DefinirDomicilioCommand(id, s.Valor), ct)).ToHttp());

        grupo.MapPut("/{id:guid}/lineas/{detalleId:guid}", async (
                Guid id, Guid detalleId, CambiarCantidadPedidoRequest s,
                ICommandHandler<CambiarCantidadPedidoCommand, Guid> handler, CancellationToken ct) =>
                (await handler.HandleAsync(new CambiarCantidadPedidoCommand(id, detalleId, s.Cantidad), ct)).ToHttp());

        // Crea la venta, así que también exige poder vender
        grupo.MapPost("/{id:guid}/cobrar", async (
                Guid id, CobrarPedidoRequest s,
                ICommandHandler<CobrarPedidoCommand, VentaRegistradaDto> handler, CancellationToken ct) =>
                (await handler.HandleAsync(new CobrarPedidoCommand(id, s.AlmacenId, s.Pagos), ct)).ToCreated(r => $"/api/ventas/{r.Id}"))
            .RequireAuthorization(Permisos.VentasVender);

        return app;
    }
}
