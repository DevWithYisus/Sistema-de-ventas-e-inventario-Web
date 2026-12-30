using Core.Domain;

namespace Ventas.Domain;

/// <summary>Celular colombiano guardado como 10 dígitos (3001234567), listo para armar enlaces de WhatsApp.</summary>
public static class Celular
{
    /// <summary>Acepta espacios, guiones, paréntesis y el prefijo +57. null si no es un celular válido.</summary>
    public static string? Normalizar(string? texto)
    {
        var digitos = new string((texto ?? "").Where(char.IsAsciiDigit).ToArray());
        if (digitos.Length == 12 && digitos.StartsWith("57", StringComparison.Ordinal))
            digitos = digitos[2..];

        return digitos.Length == 10 && digitos[0] == '3' ? digitos : null;
    }

    public static string Exigir(string? texto)
        => Normalizar(texto) ?? throw new DomainException("celular.invalido",
            "Escribe un celular colombiano de 10 dígitos que empiece por 3.");
}
