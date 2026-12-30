using Catalogo.Application.Abstracciones;

namespace Catalogo.Infrastructure.Imagenes;

/// <summary>
/// Guarda las fotos en una carpeta del servidor. Solo para desarrollo: en producción
/// el disco del contenedor se borra en cada despliegue.
/// </summary>
/// <param name="carpeta">null = sin configurar: no se pueden subir fotos.</param>
public sealed class AlmacenImagenesLocal(string? carpeta) : IAlmacenImagenes
{
    /// <summary>Va bajo /api para que Vite la reenvíe en desarrollo.</summary>
    public const string RutaPublica = "/api/imagenes";

    public bool Disponible => carpeta is not null;

    public async Task GuardarAsync(string archivo, byte[] contenido, CancellationToken ct)
    {
        var ruta = RutaCompleta(archivo);
        Directory.CreateDirectory(Path.GetDirectoryName(ruta)!);
        await File.WriteAllBytesAsync(ruta, contenido, ct);
    }

    public Task EliminarAsync(string archivo, CancellationToken ct)
    {
        if (carpeta is null) return Task.CompletedTask;

        try
        {
            var ruta = RutaCompleta(archivo);
            if (File.Exists(ruta)) File.Delete(ruta);
        }
        catch (IOException)
        {
            // Archivo en uso: queda huérfano, pero el producto ya no lo muestra
        }

        return Task.CompletedTask;
    }

    public string? ObtenerUrl(string? archivo) => archivo is null ? null : $"{RutaPublica}/{archivo}";

    private string RutaCompleta(string archivo)
        => Path.Combine(carpeta ?? throw new InvalidOperationException("Falta configurar Imagenes:Carpeta."), archivo);
}
