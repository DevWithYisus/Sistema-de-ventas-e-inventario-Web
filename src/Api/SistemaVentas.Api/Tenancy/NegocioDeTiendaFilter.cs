using Core.Application.Abstractions;
using Core.Application.Messaging;
using Core.Application.Results;
using Identidad.Application.Negocios;
using SistemaVentas.Api.Http;

namespace SistemaVentas.Api.Tenancy;

/// <summary>
/// Fija el negocio de la tienda pública a partir de la ruta, porque ahí no hay token.
/// Solo atiende los negocios de "Tienda:Negocios": los demás responden 404, sin revelar si existen.
/// </summary>
internal sealed class NegocioDeTiendaFilter(IConfiguration configuracion) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext contexto, EndpointFilterDelegate siguiente)
    {
        var http = contexto.HttpContext;
        var codigo = (http.GetRouteValue("negocio") as string ?? "").ToLowerInvariant();
        var habilitados = configuracion.GetSection("Tienda:Negocios").Get<string[]>() ?? [];

        if (!habilitados.Contains(codigo, StringComparer.OrdinalIgnoreCase))
            return Result.Failure<Guid>(Error.NotFound("tienda.no_encontrada", "Esta tienda no existe.")).ToHttp();

        var buscador = http.RequestServices.GetRequiredService<IQueryHandler<BuscarNegocioActivoQuery, Guid>>();
        var negocio = await buscador.HandleAsync(new BuscarNegocioActivoQuery(codigo), http.RequestAborted);
        if (negocio.IsFailure)
            return negocio.ToHttp();

        // A partir de aquí todas las consultas (y Row Level Security) se limitan a este negocio
        http.RequestServices.GetRequiredService<IEstablecedorDeNegocio>().Establecer(negocio.Value);
        return await siguiente(contexto);
    }
}
