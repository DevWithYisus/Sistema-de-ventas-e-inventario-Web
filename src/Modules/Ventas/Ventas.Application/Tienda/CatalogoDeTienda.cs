using Catalogo.Contracts;
using Core.Application.Common;
using Core.Application.Messaging;
using Core.Application.Results;
using Inventario.Contracts;

namespace Ventas.Application.Tienda;

// Estos datos son públicos: no agregar costos, cantidades en stock ni SKU.

public sealed record VarianteTiendaDto(Guid Id, string? Nombre, decimal Precio, bool Disponible);

/// <param name="Precio">El menor de sus variantes ("desde").</param>
/// <param name="Disponible">Al menos una variante se puede pedir.</param>
public sealed record ProductoTiendaDto(
    Guid Id, string Nombre, string? Descripcion, string? ImagenUrl, Guid? CategoriaId, string? Categoria,
    decimal Precio, bool Disponible, IReadOnlyList<VarianteTiendaDto> Variantes);

public sealed record CategoriaTiendaDto(Guid Id, string Nombre, int Productos);

// ---------- Listar ----------
public sealed record ListarProductosTiendaQuery(string? Busqueda, Guid? CategoriaId, int Pagina = 1, int TamanoPagina = 24)
    : IQuery<PaginaDto<ProductoTiendaDto>>;

internal sealed class ListarProductosTiendaHandler(ICatalogoApi catalogo, IInventarioApi inventario)
    : IQueryHandler<ListarProductosTiendaQuery, PaginaDto<ProductoTiendaDto>>
{
    public async Task<Result<PaginaDto<ProductoTiendaDto>>> HandleAsync(ListarProductosTiendaQuery query, CancellationToken ct)
    {
        if (query.Busqueda is { Length: > 100 })
            return Error.Validation("tienda.busqueda_larga", "La búsqueda es demasiado larga.");

        var pagina = Math.Clamp(query.Pagina, 1, 10_000);
        var tamano = Math.Clamp(query.TamanoPagina, 1, 48);

        var resultado = await catalogo.ListarProductosDeTiendaAsync(query.Busqueda, query.CategoriaId, pagina, tamano, ct);
        var productos = await Disponibilidad.CalcularAsync(resultado.Productos, inventario, ct);

        return new PaginaDto<ProductoTiendaDto>(productos, pagina, tamano, resultado.Total);
    }
}

// ---------- Detalle ----------
public sealed record ObtenerProductoTiendaQuery(Guid Id) : IQuery<ProductoTiendaDto>;

internal sealed class ObtenerProductoTiendaHandler(ICatalogoApi catalogo, IInventarioApi inventario)
    : IQueryHandler<ObtenerProductoTiendaQuery, ProductoTiendaDto>
{
    public async Task<Result<ProductoTiendaDto>> HandleAsync(ObtenerProductoTiendaQuery query, CancellationToken ct)
    {
        var producto = await catalogo.ObtenerProductoDeTiendaAsync(query.Id, ct);
        if (producto is null)
            return Error.NotFound("producto.no_encontrado", "Este producto no está en la tienda.");

        return (await Disponibilidad.CalcularAsync([producto], inventario, ct))[0];
    }
}

// ---------- Categorías ----------
public sealed record ListarCategoriasTiendaQuery : IQuery<IReadOnlyList<CategoriaTiendaDto>>;

internal sealed class ListarCategoriasTiendaHandler(ICatalogoApi catalogo)
    : IQueryHandler<ListarCategoriasTiendaQuery, IReadOnlyList<CategoriaTiendaDto>>
{
    public async Task<Result<IReadOnlyList<CategoriaTiendaDto>>> HandleAsync(ListarCategoriasTiendaQuery query, CancellationToken ct)
    {
        var categorias = await catalogo.ListarCategoriasDeTiendaAsync(ct);
        return Result.Success<IReadOnlyList<CategoriaTiendaDto>>(
            categorias.Select(c => new CategoriaTiendaDto(c.CategoriaId, c.Nombre, c.Productos)).ToList());
    }
}

/// <summary>Convierte el stock (suma de todos los almacenes) en un simple "disponible" o "agotado".</summary>
public static class Disponibilidad
{
    internal static async Task<IReadOnlyList<ProductoTiendaDto>> CalcularAsync(
        IReadOnlyList<ProductoDeTienda> productos, IInventarioApi inventario, CancellationToken ct)
    {
        var ids = productos.Where(DependeDelStock).SelectMany(p => p.Variantes).Select(v => v.VarianteId).ToList();
        var stock = await inventario.ObtenerDisponibleAsync(ids, null, ct);

        return productos.Select(p => ADto(p, stock)).ToList();
    }

    public static ProductoTiendaDto ADto(ProductoDeTienda p, IReadOnlyDictionary<Guid, decimal> stock)
    {
        var variantes = p.Variantes
            .Select(v => new VarianteTiendaDto(
                v.VarianteId, v.Nombre, v.Precio,
                // Menos de una unidad (ej. 0,5) no alcanza para un pedido
                Disponible: !DependeDelStock(p) || stock.GetValueOrDefault(v.VarianteId) >= 1))
            .ToList();

        return new ProductoTiendaDto(
            p.ProductoId, p.Nombre, p.Descripcion, p.ImagenUrl, p.CategoriaId, p.Categoria,
            variantes.Min(v => v.Precio), variantes.Any(v => v.Disponible), variantes);
    }

    internal static bool DependeDelStock(ProductoDeTienda p) => p.ManejaInventario && !p.PermiteStockNegativo;
}
