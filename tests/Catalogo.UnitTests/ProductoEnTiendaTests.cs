using Catalogo.Application.Productos;
using Catalogo.Domain;
using Core.Domain;

namespace Catalogo.UnitTests;

public class ProductoEnTiendaTests
{
    private static Producto Nuevo() => Producto.Crear("Alimento gato 3 kg", Guid.CreateVersion7(), "ALI-GATO-3K");

    [Fact]
    public void Un_producto_nuevo_no_se_publica_en_la_tienda()
    {
        var producto = Nuevo();

        Assert.False(producto.VisibleEnTienda);
        Assert.Null(producto.Imagen);
    }

    [Fact]
    public void Se_puede_publicar_sin_foto()
    {
        var producto = Nuevo();
        producto.DefinirVisibilidadEnTienda(true);
        Assert.True(producto.VisibleEnTienda);
    }

    [Fact]
    public void Un_producto_con_lotes_no_se_puede_publicar_pero_si_ocultar()
    {
        var producto = Nuevo();
        producto.ConfigurarTrazabilidad(lotes: true, vencimiento: false, seriales: false);

        var error = Assert.Throws<DomainException>(() => producto.DefinirVisibilidadEnTienda(true));
        Assert.Equal("producto.tienda_con_lotes", error.Code);
        producto.DefinirVisibilidadEnTienda(false);
    }

    [Fact]
    public void Reconoce_los_formatos_por_su_contenido()
    {
        Assert.Equal("webp", FormatoImagen.DetectarExtension("RIFF\0\0\0\0WEBPVP8 "u8));
        Assert.Equal("jpg", FormatoImagen.DetectarExtension([0xFF, 0xD8, 0xFF, 0xE0]));
        Assert.Equal("png", FormatoImagen.DetectarExtension([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]));
    }

    [Fact]
    public void Rechaza_lo_que_no_es_una_imagen_aceptada()
    {
        Assert.Null(FormatoImagen.DetectarExtension([]));
        Assert.Null(FormatoImagen.DetectarExtension("<svg xmlns=\"http://www.w3.org/2000/svg\">"u8));
        Assert.Null(FormatoImagen.DetectarExtension("RIFF\0\0\0\0WAVE"u8));
    }
}
