using Catalogo.Contracts;
using Ventas.Application.Tienda;

namespace Ventas.UnitTests;

public class DisponibilidadTiendaTests
{
    private static readonly Guid Chica = Guid.CreateVersion7();
    private static readonly Guid Grande = Guid.CreateVersion7();

    private static ProductoDeTienda Producto(bool manejaInventario = true, bool permiteNegativo = false) => new(
        Guid.CreateVersion7(), "Cama", null, null, null, null, manejaInventario, permiteNegativo,
        [new VarianteDeTienda(Grande, "Grande", 90_000), new VarianteDeTienda(Chica, "Chica", 50_000)]);

    [Fact]
    public void Muestra_el_menor_precio_y_la_disponibilidad_por_variante()
    {
        var dto = Disponibilidad.ADto(Producto(), new Dictionary<Guid, decimal> { [Grande] = 3 });

        Assert.Equal(50_000, dto.Precio);
        Assert.True(dto.Disponible);
        Assert.True(dto.Variantes.Single(v => v.Id == Grande).Disponible);
        Assert.False(dto.Variantes.Single(v => v.Id == Chica).Disponible);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-2)]
    [InlineData(0.5)]
    public void Sin_una_unidad_completa_queda_agotado(double stock)
    {
        var dto = Disponibilidad.ADto(Producto(), new Dictionary<Guid, decimal> { [Grande] = (decimal)stock });
        Assert.False(dto.Disponible);
    }

    [Theory]
    [InlineData(false, false)] // servicio
    [InlineData(true, true)]   // se vende sin existencias
    public void Lo_que_no_depende_del_stock_siempre_esta_disponible(bool manejaInventario, bool permiteNegativo)
    {
        var dto = Disponibilidad.ADto(Producto(manejaInventario, permiteNegativo), new Dictionary<Guid, decimal>());
        Assert.All(dto.Variantes, v => Assert.True(v.Disponible));
    }
}
