using Core.Application.Common;
using Ventas.Domain;

namespace Ventas.Application.Abstracciones;

public interface IPedidosRepositorio
{
    void Agregar(Pedido pedido);

    Task<Pedido?> ObtenerPorClaveAsync(Guid claveUnica, CancellationToken ct);

    /// <summary>Con sus líneas, sin rastrear: para validar antes de tocar el inventario.</summary>
    Task<Pedido?> ObtenerSinBloquearAsync(Guid id, CancellationToken ct);

    /// <summary>Bloquea el pedido (FOR UPDATE) y lo carga con sus líneas. Debe llamarse dentro de una transacción.</summary>
    Task<Pedido?> ObtenerParaActualizarAsync(Guid id, CancellationToken ct);

    /// <summary>El pedido del que salió una venta, para reabrirlo al anularla.</summary>
    Task<Pedido?> ObtenerPorVentaAsync(Guid ventaId, CancellationToken ct);
}

public interface IPedidosConsultas
{
    Task<PaginaDto<PedidoResumenDto>> ListarAsync(
        EstadoPedido? estado, bool soloPendientes, string? busqueda, int pagina, int tamanoPagina, CancellationToken ct);
    Task<int> ContarNuevosAsync(CancellationToken ct);
    Task<PedidoDto?> ObtenerAsync(Guid id, CancellationToken ct);
}

/// <param name="Domicilio">null = por confirmar.</param>
public sealed record PedidoResumenDto(
    Guid Id, string Numero, DateTimeOffset Fecha, EstadoPedido Estado,
    string ClienteNombre, string Celular, string Ciudad, string Barrio,
    int Unidades, decimal Subtotal, decimal? Domicilio, bool Cobrado);

/// <param name="Coincidencias">Sin cliente vinculado: clientes registrados con el mismo celular, para sugerirlos.</param>
/// <param name="MismoNombre">Nadie tiene ese celular, pero hay clientes con un nombre parecido: evita duplicarlos.</param>
public sealed record ClientesDelPedido(
    ClienteResumenDto? Vinculado, IReadOnlyList<ClienteResumenDto> Coincidencias, IReadOnlyList<ClienteResumenDto> MismoNombre);

/// <param name="Disponible">Stock actual; null si no aplica (servicio, pedido cobrado o cancelado).</param>
public sealed record PedidoLineaDto(
    Guid Id, Guid VarianteId, string Sku, string Descripcion, int Cantidad, decimal PrecioUnitario, decimal Total,
    decimal? Disponible = null);

public sealed record PedidoDto(
    Guid Id, string Numero, DateTimeOffset Fecha, EstadoPedido Estado,
    string ClienteNombre, string Celular, string Ciudad, string Direccion, string? Complemento, string Barrio,
    string? Observacion, MetodoPago FormaPago,
    decimal Subtotal, decimal? Domicilio,
    Guid? VentaId, string? VentaNumero, DateTimeOffset? CobradoEn, string? MotivoCancelacion,
    IReadOnlyList<PedidoLineaDto> Lineas,
    Guid? ClienteId, ClientesDelPedido? Clientes = null);
