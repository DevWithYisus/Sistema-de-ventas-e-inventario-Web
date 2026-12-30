using Core.Domain;
using Ventas.Domain;

namespace Ventas.UnitTests;

public class PedidoTests
{
    private const decimal GratisSobre = 80_000;
    private static readonly DateTimeOffset Ahora = new(2026, 12, 30, 15, 0, 0, TimeSpan.Zero);

    private static Pedido Nuevo(params (int Cantidad, decimal Precio)[] lineas)
    {
        var pedido = Pedido.Crear("PED-000001", Guid.CreateVersion7(), Ahora,
            new DatosDeEntrega("Ana", "+57 300 123 4567", "Bogotá", "Calle 1 # 2-3", null, "Centro", null), MetodoPago.Efectivo);
        foreach (var (cantidad, precio) in lineas)
            pedido.AgregarLinea(Guid.CreateVersion7(), "SKU", "Producto", cantidad, precio, GratisSobre);
        return pedido;
    }

    private static string Codigo(Action accion) => Assert.Throws<DomainException>(accion).Code;

    [Fact]
    public void Domicilio_gratis_solo_si_el_subtotal_es_mayor_a_80000()
    {
        Assert.Equal(0, Nuevo((1, 80_001)).Domicilio);
        Assert.Null(Nuevo((1, 80_000)).Domicilio);
        Assert.Null(Nuevo((2, 10_000)).Domicilio);
    }

    [Fact]
    public void Al_bajar_del_limite_el_domicilio_vuelve_a_quedar_por_confirmar()
    {
        var pedido = Nuevo((2, 45_000));
        pedido.CambiarCantidad(pedido.Detalles.First().Id, 1, GratisSobre);

        Assert.Equal(45_000, pedido.Subtotal);
        Assert.Null(pedido.Domicilio);
    }

    [Fact]
    public void Un_domicilio_escrito_a_mano_se_respeta_si_no_se_cruza_el_limite()
    {
        var pedido = Nuevo((3, 10_000));
        pedido.DefinirDomicilio(7_000);
        pedido.CambiarCantidad(pedido.Detalles.First().Id, 2, GratisSobre);

        Assert.Equal(27_000, pedido.Total);
    }

    [Fact]
    public void Recorrido_completo_y_no_se_entrega_sin_cobrar()
    {
        var pedido = Nuevo((1, 20_000));
        Assert.Equal("pedido.domicilio_pendiente", Codigo(pedido.Confirmar));
        pedido.DefinirDomicilio(6_000);
        Assert.Equal("pedido.no_cobrable", Codigo(pedido.ExigirCobrable));

        pedido.Confirmar();
        pedido.Despachar();
        Assert.Equal("pedido.sin_cobrar", Codigo(pedido.Entregar));

        pedido.MarcarCobrado(Guid.CreateVersion7(), Ahora);
        pedido.Entregar();
        Assert.Equal(EstadoPedido.Entregado, pedido.Estado);
    }

    [Fact]
    public void Un_pedido_cobrado_no_se_cobra_dos_veces_ni_se_cambia_ni_se_cancela()
    {
        var pedido = Nuevo((1, 90_000));
        pedido.Confirmar();
        pedido.MarcarCobrado(Guid.CreateVersion7(), Ahora);

        Assert.Equal("pedido.ya_cobrado", Codigo(() => pedido.MarcarCobrado(Guid.CreateVersion7(), Ahora)));
        Assert.Equal("pedido.ya_cobrado", Codigo(() => pedido.DefinirDomicilio(1)));
        Assert.Equal("pedido.ya_cobrado", Codigo(() => pedido.Cancelar("x")));
    }

    [Fact]
    public void Al_anular_la_venta_queda_otra_vez_por_cobrar()
    {
        var pedido = Nuevo((1, 90_000));
        pedido.Confirmar();
        pedido.Despachar();
        pedido.MarcarCobrado(Guid.CreateVersion7(), Ahora);
        pedido.Entregar();
        pedido.RevertirCobro();

        Assert.Equal(EstadoPedido.EnCamino, pedido.Estado);
        pedido.ExigirCobrable();
    }

    [Fact]
    public void No_puede_quedar_vacio_ni_salir_de_las_ciudades_con_domicilio()
    {
        var pedido = Nuevo((1, 5_000));
        Assert.Equal("pedido.sin_lineas", Codigo(() => pedido.CambiarCantidad(pedido.Detalles.First().Id, 0, GratisSobre)));
        Assert.Equal("pedido.ciudad_sin_cobertura", Codigo(() => Pedido.Crear("P", Guid.CreateVersion7(), Ahora,
            new DatosDeEntrega("Ana", "3001234567", "Cali", "Calle 1", null, "Centro", null), MetodoPago.Efectivo)));
    }

    [Fact]
    public void El_celular_del_cliente_es_obligatorio_y_queda_limpio()
    {
        static Cliente Crear(string? celular) => Cliente.Crear("Ana", null, celular, null, null, null, null);

        Assert.Equal("3001234567", Crear("+57 300 123 4567").Telefono);
        Assert.Equal("celular.invalido", Codigo(() => Crear(null)));
        Assert.Equal("celular.invalido", Codigo(() => Crear("6017654321")));
    }

    [Fact]
    public void Cambiar_el_celular_conserva_el_resto_de_la_ficha()
    {
        var cliente = Cliente.Crear("Ana", "123", "3001234567", "Calle 1", null, null, "Tiene 2 gatos");

        cliente.CambiarCelular("+57 310 000 0002");

        Assert.Equal(("3100000002", "123", "Calle 1", "Tiene 2 gatos"),
            (cliente.Telefono, cliente.Documento, cliente.Direccion, cliente.Notas));
        Assert.Equal("celular.invalido", Codigo(() => cliente.CambiarCelular("123")));
    }

    [Fact]
    public void No_se_cambia_el_cliente_de_un_pedido_cobrado()
    {
        var pedido = Nuevo((1, 90_000));
        pedido.VincularCliente(Guid.CreateVersion7());
        pedido.Confirmar();
        pedido.MarcarCobrado(Guid.CreateVersion7(), Ahora);

        Assert.Equal("pedido.ya_cobrado", Codigo(() => pedido.VincularCliente(null)));
    }

    [Theory]
    [InlineData("300 123 4567", "3001234567")]
    [InlineData("+57 (300) 123-4567", "3001234567")]
    [InlineData("6011234567", null)]
    [InlineData("300123", null)]
    [InlineData(null, null)]
    public void Normaliza_el_celular(string? texto, string? esperado) => Assert.Equal(esperado, Celular.Normalizar(texto));

    [Fact]
    public void El_domicilio_entra_en_la_venta_como_linea_sin_inventario()
    {
        var venta = Venta.Crear(Guid.CreateVersion7(), Guid.CreateVersion7(), Ahora, "Ana", null, null);
        venta.AgregarLinea(Guid.CreateVersion7(), "A", "Arena", 2, 10_000, 0, 0, afectaInventario: true);
        var domicilio = venta.AgregarDomicilio(6_000);

        Assert.Equal(26_000, venta.Total);
        Assert.False(domicilio.AfectaInventario);
    }
}
