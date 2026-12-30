namespace Catalogo.Application.Productos;

/// <summary>
/// Reconoce la imagen por sus primeros bytes, no por el nombre ni el tipo que diga el navegador.
/// SVG no se acepta: puede contener código.
/// </summary>
public static class FormatoImagen
{
    /// <summary>Extensión del archivo (webp, jpg o png), o null si no es una imagen aceptada.</summary>
    public static string? DetectarExtension(ReadOnlySpan<byte> contenido)
    {
        if (contenido.Length >= 12 && contenido[..4].SequenceEqual("RIFF"u8) && contenido[8..12].SequenceEqual("WEBP"u8))
            return "webp";

        if (contenido.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]))
            return "jpg";

        if (contenido.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))
            return "png";

        return null;
    }
}
