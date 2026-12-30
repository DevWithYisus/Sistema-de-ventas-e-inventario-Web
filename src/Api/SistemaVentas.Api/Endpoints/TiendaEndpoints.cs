using Core.Application.Common;
using Core.Application.Messaging;
using SistemaVentas.Api.Http;
using SistemaVentas.Api.Tenancy;
using Ventas.Application.Tienda;

namespace SistemaVentas.Api.Endpoints;

/// <summary>Tienda en línea: público, sin sesión. No devolver aquí costos, cantidades ni datos de clientes.</summary>
public static class TiendaEndpoints
{
    public static IEndpointRouteBuilder MapTiendaEndpoints(this IEndpointRouteBuilder app)
    {
        var grupo = app.MapGroup("/api/tienda/{negocio}")
            .WithTags("Tienda")
            .AllowAnonymous()
            .RequireRateLimiting("tienda")
            .AddEndpointFilter<NegocioDeTiendaFilter>();

        // ?busqueda=gato&categoriaId=...&pagina=1&tamanoPagina=24
        grupo.MapGet("/productos", async (
                string? busqueda,
                Guid? categoriaId,
                int? pagina,
                int? tamanoPagina,
                IQueryHandler<ListarProductosTiendaQuery, PaginaDto<ProductoTiendaDto>> handler,
                CancellationToken ct) =>
                (await handler.HandleAsync(
                    new ListarProductosTiendaQuery(busqueda, categoriaId, pagina ?? 1, tamanoPagina ?? 24), ct)).ToHttp());

        grupo.MapGet("/productos/{id:guid}", async (
                Guid id,
                IQueryHandler<ObtenerProductoTiendaQuery, ProductoTiendaDto> handler,
                CancellationToken ct) =>
                (await handler.HandleAsync(new ObtenerProductoTiendaQuery(id), ct)).ToHttp());

        grupo.MapGet("/categorias", async (
                IQueryHandler<ListarCategoriasTiendaQuery, IReadOnlyList<CategoriaTiendaDto>> handler,
                CancellationToken ct) =>
                (await handler.HandleAsync(new ListarCategoriasTiendaQuery(), ct)).ToHttp());

        return app;
    }
}
