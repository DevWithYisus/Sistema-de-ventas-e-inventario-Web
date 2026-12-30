using Core.Application.Messaging;
using Core.Application.Results;
using Core.Domain;
using Ventas.Application.Abstracciones;
using Ventas.Application.Configuracion;
using Ventas.Domain;

namespace Ventas.Application.Tienda;

/// <summary>Lo que la página de la tienda necesita saber (público).</summary>
public sealed record InfoTiendaDto(
    string Nombre, string? Whatsapp, decimal? DomicilioGratisSobre,
    IReadOnlyList<string> Ciudades, IReadOnlyList<MetodoPago> FormasDePago, int CantidadMaxima);

public sealed record ObtenerInfoTiendaQuery : IQuery<InfoTiendaDto>;

internal sealed class ObtenerInfoTiendaHandler(IConfiguracionVentasRepositorio repositorio)
    : IQueryHandler<ObtenerInfoTiendaQuery, InfoTiendaDto>
{
    public async Task<Result<InfoTiendaDto>> HandleAsync(ObtenerInfoTiendaQuery query, CancellationToken ct)
    {
        var c = await repositorio.ObtenerAsync(ct) ?? ConfiguracionVentas.CrearPorDefecto(ConfiguracionVigente.NombrePorDefecto);
        return new InfoTiendaDto(c.NombreComercial, c.TiendaWhatsapp, c.DomicilioGratisSobre,
            Pedido.CiudadesDeEntrega, Pedido.FormasDePago, Pedido.CantidadMaximaPorLinea);
    }
}

/// <param name="Whatsapp">Celular que recibe los mensajes de los clientes; null = sin definir.</param>
/// <param name="DomicilioGratisSobre">null = el domicilio nunca es gratis.</param>
public sealed record ConfigurarTiendaCommand(string? Whatsapp, decimal? DomicilioGratisSobre) : ICommand<ConfiguracionVentasDto>;

internal sealed class ConfigurarTiendaHandler(IConfiguracionVentasRepositorio repositorio, IVentasUnitOfWork unitOfWork)
    : ICommandHandler<ConfigurarTiendaCommand, ConfiguracionVentasDto>
{
    public async Task<Result<ConfiguracionVentasDto>> HandleAsync(ConfigurarTiendaCommand command, CancellationToken ct)
    {
        var configuracion = await repositorio.ObtenerOCrearAsync(ct);
        try
        {
            configuracion.ConfigurarTienda(command.Whatsapp, command.DomicilioGratisSobre);
        }
        catch (DomainException ex)
        {
            return Error.Validation(ex.Code, ex.Message);
        }

        await unitOfWork.SaveChangesAsync(ct);
        return configuracion.ADto();
    }
}
