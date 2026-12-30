using Catalogo.Application.Abstracciones;
using Core.Application.Messaging;
using Core.Application.Results;

namespace Catalogo.Application.Productos;

public sealed record ImagenProductoDto(string? ImagenUrl);

// ---------- Subir o reemplazar la foto ----------
public sealed record CambiarImagenProductoCommand(Guid ProductoId, Stream Contenido) : ICommand<ImagenProductoDto>;

internal sealed class CambiarImagenProductoHandler(
    ICatalogoRepositorio repositorio,
    ICatalogoUnitOfWork unitOfWork,
    IAlmacenImagenes imagenes) : ICommandHandler<CambiarImagenProductoCommand, ImagenProductoDto>
{
    /// <summary>El frontend reduce la foto antes de subirla; esto es solo un tope de seguridad.</summary>
    private const int TamanoMaximo = 3 * 1024 * 1024;

    public async Task<Result<ImagenProductoDto>> HandleAsync(CambiarImagenProductoCommand command, CancellationToken ct)
    {
        if (!imagenes.Disponible)
            return Error.Conflict("imagenes.no_configuradas", "Este servidor aún no tiene configurado dónde guardar las fotos.");

        var producto = await repositorio.ObtenerProductoAsync(command.ProductoId, ct);
        if (producto is null)
            return Error.NotFound("producto.no_encontrado", "El producto no existe.");

        var contenido = await LeerAsync(command.Contenido, ct);
        if (contenido is null)
            return Error.Validation("imagen.muy_grande", "La foto pesa demasiado (máximo 3 MB).");

        if (FormatoImagen.DetectarExtension(contenido) is not { } extension)
            return Error.Validation("imagen.formato_invalido", "La foto debe ser JPG, PNG o WebP.");

        // Nombre nuevo en cada cambio: así los navegadores no muestran la foto anterior guardada
        var anterior = producto.Imagen;
        var archivo = $"{producto.TenantId:N}/{Guid.CreateVersion7():N}.{extension}";

        await imagenes.GuardarAsync(archivo, contenido, ct);
        try
        {
            producto.CambiarImagen(archivo);
            await unitOfWork.SaveChangesAsync(ct);
        }
        catch
        {
            await imagenes.EliminarAsync(archivo, CancellationToken.None);
            throw;
        }

        if (anterior is not null)
            await imagenes.EliminarAsync(anterior, CancellationToken.None);

        return new ImagenProductoDto(imagenes.ObtenerUrl(archivo));
    }

    /// <summary>null si supera el tamaño máximo; deja de leer en cuanto lo supera.</summary>
    private static async Task<byte[]?> LeerAsync(Stream origen, CancellationToken ct)
    {
        using var memoria = new MemoryStream();
        var bloque = new byte[81920];
        int leidos;
        while ((leidos = await origen.ReadAsync(bloque, ct)) > 0)
        {
            if (memoria.Length + leidos > TamanoMaximo) return null;
            memoria.Write(bloque, 0, leidos);
        }

        return memoria.ToArray();
    }
}

// ---------- Quitar la foto ----------
public sealed record QuitarImagenProductoCommand(Guid ProductoId) : ICommand<Guid>;

internal sealed class QuitarImagenProductoHandler(
    ICatalogoRepositorio repositorio,
    ICatalogoUnitOfWork unitOfWork,
    IAlmacenImagenes imagenes) : ICommandHandler<QuitarImagenProductoCommand, Guid>
{
    public async Task<Result<Guid>> HandleAsync(QuitarImagenProductoCommand command, CancellationToken ct)
    {
        var producto = await repositorio.ObtenerProductoAsync(command.ProductoId, ct);
        if (producto is null)
            return Error.NotFound("producto.no_encontrado", "El producto no existe.");

        if (producto.Imagen is not { } archivo)
            return producto.Id;

        producto.CambiarImagen(null);
        await unitOfWork.SaveChangesAsync(ct);
        await imagenes.EliminarAsync(archivo, CancellationToken.None);

        return producto.Id;
    }
}
