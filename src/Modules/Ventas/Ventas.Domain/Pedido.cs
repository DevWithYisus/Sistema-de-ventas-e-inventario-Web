using Core.Domain;

namespace Ventas.Domain;

public enum EstadoPedido
{
    Nuevo,        // recién llegado de la tienda
    Confirmado,   // se habló con el cliente y el domicilio está definido
    EnCamino,
    Entregado,
    Cancelado
}

/// <param name="Celular">10 dígitos; se normaliza al crear el pedido.</param>
public sealed record DatosDeEntrega(
    string Nombre, string Celular, string Ciudad, string Direccion, string? Complemento, string Barrio, string? Observacion);

/// <summary>
/// Pedido hecho por un cliente en la tienda en línea. NO es una venta: no mueve inventario ni caja
/// hasta que se cobra (ahí se crea la venta y queda enlazada en VentaId).
/// Conserva los precios que vio el cliente aunque el catálogo cambie después.
/// </summary>
public sealed class Pedido : AuditedEntity
{
    /// <summary>Únicas ciudades con domicilio.</summary>
    public static readonly IReadOnlyList<string> CiudadesDeEntrega = ["Bogotá", "Soacha"];

    /// <summary>Formas de pago que se ofrecen en la tienda. Es una intención: el pago real se registra al cobrar.</summary>
    public static readonly IReadOnlyList<MetodoPago> FormasDePago = [MetodoPago.Efectivo, MetodoPago.Transferencia];

    public const int CantidadMaximaPorLinea = 50;

    private readonly List<PedidoDetalle> _detalles = [];

    private Pedido() { }

    public string Numero { get; private set; } = null!;
    public DateTimeOffset Fecha { get; private set; }
    public EstadoPedido Estado { get; private set; } = EstadoPedido.Nuevo;

    /// <summary>La genera la tienda: si el cliente toca dos veces o se le va la señal, no se duplica el pedido.</summary>
    public Guid ClaveUnica { get; private set; }

    public string ClienteNombre { get; private set; } = null!;
    public string Celular { get; private set; } = null!;
    public string Ciudad { get; private set; } = null!;
    public string Direccion { get; private set; } = null!;
    public string? Complemento { get; private set; }
    public string Barrio { get; private set; } = null!;
    public string? Observacion { get; private set; }
    public MetodoPago FormaPago { get; private set; }

    /// <summary>Cuándo autorizó el tratamiento de sus datos personales (Ley 1581 de 2012).</summary>
    public DateTimeOffset AutorizoDatosEn { get; private set; }

    public decimal Subtotal { get; private set; }

    /// <summary>null = por confirmar con el cliente; 0 = gratis.</summary>
    public decimal? Domicilio { get; private set; }

    /// <summary>Con el domicilio, si ya está definido.</summary>
    public decimal Total => Subtotal + (Domicilio ?? 0);

    /// <summary>
    /// Cliente registrado al que se le suma la compra. Lo vincula quien atiende, nunca la tienda sola:
    /// cualquiera puede escribir el celular de otro y gastarle los puntos o el cupo.
    /// </summary>
    public Guid? ClienteId { get; private set; }

    /// <summary>Venta creada al cobrar. null = sin cobrar.</summary>
    public Guid? VentaId { get; private set; }
    public DateTimeOffset? CobradoEn { get; private set; }
    public string? MotivoCancelacion { get; private set; }

    public bool Cobrado => VentaId is not null;

    public IReadOnlyCollection<PedidoDetalle> Detalles => _detalles;

    public static Pedido Crear(
        string numero, Guid claveUnica, DateTimeOffset ahora, DatosDeEntrega entrega, MetodoPago formaPago)
    {
        if (claveUnica == Guid.Empty)
            throw new DomainException("pedido.clave_requerida", "Falta la clave única del pedido.");
        if (!CiudadesDeEntrega.Contains(entrega.Ciudad))
            throw new DomainException("pedido.ciudad_sin_cobertura",
                $"Por ahora solo hacemos domicilios en {string.Join(" y ", CiudadesDeEntrega)}.");
        if (!FormasDePago.Contains(formaPago))
            throw new DomainException("pedido.forma_pago_invalida", "Esa forma de pago no está disponible en la tienda.");

        return new Pedido
        {
            Numero = Guard.NoVacio(numero, nameof(numero), 30),
            ClaveUnica = claveUnica,
            Fecha = ahora,
            AutorizoDatosEn = ahora,
            ClienteNombre = Guard.NoVacio(entrega.Nombre, "nombre", 150),
            Celular = Domain.Celular.Exigir(entrega.Celular),
            Ciudad = entrega.Ciudad,
            Direccion = Guard.NoVacio(entrega.Direccion, "dirección", 200),
            Complemento = Guard.Opcional(entrega.Complemento, "complemento", 200),
            Barrio = Guard.NoVacio(entrega.Barrio, "barrio", 100),
            Observacion = Guard.Opcional(entrega.Observacion, "observación", 500),
            FormaPago = formaPago
        };
    }

    /// <param name="domicilioGratisSobre">Un subtotal MAYOR a este valor no paga domicilio. null = nunca es gratis.</param>
    public void AgregarLinea(
        Guid varianteId, string sku, string descripcion, int cantidad, decimal precioUnitario, decimal? domicilioGratisSobre)
    {
        ExigirEditable();
        _detalles.Add(PedidoDetalle.Crear(Id, varianteId, sku, descripcion, cantidad, precioUnitario));
        Recalcular(domicilioGratisSobre);
    }

    /// <summary>Ajuste acordado con el cliente (ej. no alcanza el stock). Cantidad 0 quita la línea.</summary>
    public void CambiarCantidad(Guid detalleId, int cantidad, decimal? domicilioGratisSobre)
    {
        ExigirEditable();

        var detalle = _detalles.FirstOrDefault(d => d.Id == detalleId)
            ?? throw new DomainException("pedido.linea_no_encontrada", "Ese producto ya no está en el pedido.");

        if (cantidad == 0)
        {
            if (_detalles.Count == 1)
                throw new DomainException("pedido.sin_lineas", "El pedido no puede quedar vacío. Si ya no va, cancélalo.");
            _detalles.Remove(detalle);
        }
        else
        {
            detalle.CambiarCantidad(cantidad);
        }

        Recalcular(domicilioGratisSobre);
    }

    public void DefinirDomicilio(decimal valor)
    {
        ExigirEditable();
        Domicilio = Dinero.Redondear(Guard.NoNegativo(valor, "domicilio"));
    }

    /// <param name="clienteId">null = sin cliente registrado.</param>
    public void VincularCliente(Guid? clienteId)
    {
        ExigirEditable();
        ClienteId = clienteId;
    }

    public void Confirmar()
    {
        ExigirEstado(EstadoPedido.Nuevo);
        ExigirDomicilio();
        Estado = EstadoPedido.Confirmado;
    }

    public void Despachar()
    {
        ExigirEstado(EstadoPedido.Confirmado);
        ExigirDomicilio();
        Estado = EstadoPedido.EnCamino;
    }

    /// <summary>Exige que esté cobrado: así ninguna entrega se queda sin registrar como venta.</summary>
    public void Entregar()
    {
        ExigirEstado(EstadoPedido.EnCamino);
        if (!Cobrado)
            throw new DomainException("pedido.sin_cobrar", "Cobra el pedido antes de marcarlo como entregado.");
        Estado = EstadoPedido.Entregado;
    }

    public void Cancelar(string? motivo)
    {
        if (Cobrado)
            throw new DomainException("pedido.ya_cobrado", "El pedido ya se cobró. Anula primero la venta y después cancélalo.");
        if (Estado is EstadoPedido.Entregado or EstadoPedido.Cancelado)
            throw new DomainException("pedido.estado_invalido", "Este pedido ya terminó y no se puede cancelar.");

        MotivoCancelacion = Guard.NoVacio(motivo, "motivo", 250);
        Estado = EstadoPedido.Cancelado;
    }

    /// <summary>Lanza si no se puede cobrar ahora.</summary>
    public void ExigirCobrable()
    {
        if (Cobrado)
            throw new DomainException("pedido.ya_cobrado", "Este pedido ya se cobró.");
        if (Estado is not (EstadoPedido.Confirmado or EstadoPedido.EnCamino))
            throw new DomainException("pedido.no_cobrable", "Confirma el pedido antes de cobrarlo.");
        ExigirDomicilio();
    }

    public void MarcarCobrado(Guid ventaId, DateTimeOffset ahora)
    {
        ExigirCobrable();
        VentaId = ventaId;
        CobradoEn = ahora;
    }

    /// <summary>Al anular su venta: queda otra vez por cobrar.</summary>
    public void RevertirCobro()
    {
        VentaId = null;
        CobradoEn = null;
        if (Estado == EstadoPedido.Entregado) Estado = EstadoPedido.EnCamino;
    }

    /// <summary>El domicilio solo cambia si el subtotal cruza el límite: respeta el valor que se haya escrito a mano.</summary>
    private void Recalcular(decimal? gratisSobre)
    {
        var eraGratis = Subtotal > gratisSobre;
        Subtotal = _detalles.Sum(d => d.Total);
        var esGratis = Subtotal > gratisSobre;

        if (esGratis && !eraGratis) Domicilio = 0;
        else if (!esGratis && eraGratis) Domicilio = null;
    }

    private void ExigirDomicilio()
    {
        if (Domicilio is null)
            throw new DomainException("pedido.domicilio_pendiente", "Primero define el valor del domicilio (0 si es gratis).");
    }

    private void ExigirEditable()
    {
        if (Cobrado)
            throw new DomainException("pedido.ya_cobrado", "El pedido ya se cobró y no se puede modificar.");
        if (Estado is EstadoPedido.Entregado or EstadoPedido.Cancelado)
            throw new DomainException("pedido.no_editable", "Este pedido ya terminó y no se puede modificar.");
    }

    private void ExigirEstado(EstadoPedido esperado)
    {
        if (Estado != esperado)
            throw new DomainException("pedido.estado_invalido", "El pedido cambió de estado. Actualiza la pantalla e inténtalo de nuevo.");
    }
}

public sealed class PedidoDetalle : TenantEntity
{
    private PedidoDetalle() { }

    public Guid PedidoId { get; private set; }

    /// <summary>Referencia lógica a la variante del catálogo.</summary>
    public Guid VarianteId { get; private set; }

    // Copias al momento del pedido
    public string Sku { get; private set; } = null!;
    public string Descripcion { get; private set; } = null!;
    public int Cantidad { get; private set; }
    public decimal PrecioUnitario { get; private set; }
    public decimal Total { get; private set; }

    internal static PedidoDetalle Crear(
        Guid pedidoId, Guid varianteId, string sku, string descripcion, int cantidad, decimal precioUnitario)
    {
        var detalle = new PedidoDetalle
        {
            PedidoId = pedidoId,
            VarianteId = varianteId,
            Sku = Guard.NoVacio(sku, nameof(sku), 60),
            Descripcion = Guard.NoVacio(descripcion, nameof(descripcion), 400),
            PrecioUnitario = Guard.Positivo(precioUnitario, nameof(precioUnitario))
        };
        detalle.CambiarCantidad(cantidad);
        return detalle;
    }

    internal void CambiarCantidad(int cantidad)
    {
        if (cantidad is < 1 or > Pedido.CantidadMaximaPorLinea)
            throw new DomainException("pedido.cantidad_invalida",
                $"La cantidad debe estar entre 1 y {Pedido.CantidadMaximaPorLinea}.");

        Cantidad = cantidad;
        Total = Dinero.Redondear(cantidad * PrecioUnitario);   // igual que VentaDetalle: al cobrar deben cuadrar
    }
}
