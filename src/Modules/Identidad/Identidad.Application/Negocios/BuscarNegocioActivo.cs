using Core.Application.Messaging;
using Core.Application.Results;
using Identidad.Application.Abstracciones;

namespace Identidad.Application.Negocios;

/// <summary>Id de un negocio activo a partir de su código. Lo usa la tienda pública, donde no hay token.</summary>
public sealed record BuscarNegocioActivoQuery(string Codigo) : IQuery<Guid>;

internal sealed class BuscarNegocioActivoHandler(IIdentidadRepositorio repositorio) : IQueryHandler<BuscarNegocioActivoQuery, Guid>
{
    public async Task<Result<Guid>> HandleAsync(BuscarNegocioActivoQuery query, CancellationToken ct)
    {
        var negocio = await repositorio.ObtenerNegocioPorCodigoAsync(query.Codigo, ct);
        if (negocio is not { Activo: true })
            return Error.NotFound("tienda.no_encontrada", "Esta tienda no existe.");

        return negocio.Id;
    }
}
