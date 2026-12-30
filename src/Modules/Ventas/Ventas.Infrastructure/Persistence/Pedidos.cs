using Core.Application.Common;
using Microsoft.EntityFrameworkCore;
using Ventas.Application.Abstracciones;
using Ventas.Domain;

namespace Ventas.Infrastructure.Persistence;

internal sealed class PedidosRepositorio(VentasDbContext db) : IPedidosRepositorio
{
    public void Agregar(Pedido pedido) => db.Pedidos.Add(pedido);

    public Task<Pedido?> ObtenerPorClaveAsync(Guid claveUnica, CancellationToken ct)
        => db.Pedidos.AsNoTracking().FirstOrDefaultAsync(p => p.ClaveUnica == claveUnica, ct);

    public Task<Pedido?> ObtenerSinBloquearAsync(Guid id, CancellationToken ct)
        => db.Pedidos.AsNoTracking().Include(p => p.Detalles).FirstOrDefaultAsync(p => p.Id == id, ct);

    public async Task<Pedido?> ObtenerParaActualizarAsync(Guid id, CancellationToken ct)
    {
        var tenantId = db.CurrentTenantId;

        await db.Database.ExecuteSqlAsync($"""
            SELECT 1 FROM ventas.pedidos
            WHERE id = {id} AND tenant_id = {tenantId}
            FOR UPDATE
            """, ct);

        return await db.Pedidos.Include(p => p.Detalles).FirstOrDefaultAsync(p => p.Id == id, ct);
    }

    public async Task<Pedido?> ObtenerPorVentaAsync(Guid ventaId, CancellationToken ct)
    {
        var id = await db.Pedidos.Where(p => p.VentaId == ventaId).Select(p => (Guid?)p.Id).FirstOrDefaultAsync(ct);
        return id is null ? null : await ObtenerParaActualizarAsync(id.Value, ct);
    }
}

internal sealed class PedidosConsultas(VentasDbContext db) : IPedidosConsultas
{
    public async Task<PaginaDto<PedidoResumenDto>> ListarAsync(
        EstadoPedido? estado, bool soloPendientes, string? busqueda, int pagina, int tamanoPagina, CancellationToken ct)
    {
        var consulta = db.Pedidos.AsNoTracking();

        if (estado is { } e) consulta = consulta.Where(p => p.Estado == e);
        if (soloPendientes)
            consulta = consulta.Where(p => p.Estado != EstadoPedido.Entregado && p.Estado != EstadoPedido.Cancelado);

        if (!string.IsNullOrWhiteSpace(busqueda))
        {
            var patron = $"%{busqueda.Trim().Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_")}%";
            consulta = consulta.Where(p =>
                EF.Functions.ILike(p.Numero, patron) ||
                EF.Functions.ILike(p.ClienteNombre, patron) ||
                EF.Functions.ILike(p.Celular, patron));
        }

        var total = await consulta.CountAsync(ct);
        var items = await consulta
            .OrderByDescending(p => p.Fecha).ThenByDescending(p => p.Id)
            .Skip((pagina - 1) * tamanoPagina)
            .Take(tamanoPagina)
            .Select(p => new PedidoResumenDto(
                p.Id, p.Numero, p.Fecha, p.Estado, p.ClienteNombre, p.Celular, p.Ciudad, p.Barrio,
                p.Detalles.Sum(d => d.Cantidad), p.Subtotal, p.Domicilio, p.VentaId != null))
            .ToListAsync(ct);

        return new PaginaDto<PedidoResumenDto>(items, pagina, tamanoPagina, total);
    }

    public Task<int> ContarNuevosAsync(CancellationToken ct)
        => db.Pedidos.CountAsync(p => p.Estado == EstadoPedido.Nuevo, ct);

    public Task<PedidoDto?> ObtenerAsync(Guid id, CancellationToken ct)
        => db.Pedidos
            .AsNoTracking()
            .Where(p => p.Id == id)
            .Select(p => new PedidoDto(
                p.Id, p.Numero, p.Fecha, p.Estado,
                p.ClienteNombre, p.Celular, p.Ciudad, p.Direccion, p.Complemento, p.Barrio,
                p.Observacion, p.FormaPago, p.Subtotal, p.Domicilio,
                p.VentaId, db.Ventas.Where(v => v.Id == p.VentaId).Select(v => v.Numero).FirstOrDefault(),
                p.CobradoEn, p.MotivoCancelacion,
                p.Detalles.OrderBy(d => d.Id)
                    .Select(d => new PedidoLineaDto(d.Id, d.VarianteId, d.Sku, d.Descripcion, d.Cantidad, d.PrecioUnitario, d.Total, null))
                    .ToList(),
                p.ClienteId, null))
            .FirstOrDefaultAsync(ct);
}
