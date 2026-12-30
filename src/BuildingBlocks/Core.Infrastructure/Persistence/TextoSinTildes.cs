using Microsoft.EntityFrameworkCore;

namespace Core.Infrastructure.Persistence;

/// <summary>Para que "champu" encuentre "Champú": se quitan las tildes en la base y en lo que se busca.</summary>
public static class TextoSinTildes
{
    // Misma posición = misma letra
    public const string Con = "áéíóúüñÁÉÍÓÚÜÑ";
    public const string Sin = "aeiouunAEIOUUN";

    /// <summary>Función translate() de PostgreSQL: cambia letra por letra. Solo sirve dentro de consultas.</summary>
    public static string Translate(string texto, string desde, string hasta)
        => throw new NotSupportedException("Solo se puede usar en consultas a la base de datos.");

    /// <summary>Cada DbContext que use Translate debe registrarla en su modelo.</summary>
    public static void Registrar(ModelBuilder modelBuilder)
        => modelBuilder.HasDbFunction(typeof(TextoSinTildes).GetMethod(nameof(Translate))!).HasName("translate").IsBuiltIn();

    public static string Quitar(string texto)
        => string.Create(texto.Length, texto, (destino, origen) =>
        {
            for (var i = 0; i < origen.Length; i++)
            {
                var posicion = Con.IndexOf(origen[i]);
                destino[i] = posicion < 0 ? origen[i] : Sin[posicion];
            }
        });
}
