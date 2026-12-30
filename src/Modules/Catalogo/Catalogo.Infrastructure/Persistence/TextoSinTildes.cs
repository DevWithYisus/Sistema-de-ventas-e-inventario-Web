namespace Catalogo.Infrastructure.Persistence;

/// <summary>Para que "champu" encuentre "Champú": se quitan las tildes en la base y en lo que se busca.</summary>
internal static class TextoSinTildes
{
    // Misma posición = misma letra
    public const string Con = "áéíóúüñÁÉÍÓÚÜÑ";
    public const string Sin = "aeiouunAEIOUUN";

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
