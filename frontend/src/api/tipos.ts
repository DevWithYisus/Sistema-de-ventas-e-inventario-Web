// Tipos de las respuestas de la API. Reflejan los DTO del backend (JSON en camelCase,
// enums como texto, decimal como number, DateOnly como "aaaa-mm-dd", DateTimeOffset como ISO).

export type MetodoPago = "Efectivo" | "Tarjeta" | "Transferencia" | "Otro" | "Credito" | "Puntos";
export type EstadoVenta = "Borrador" | "Completada" | "Anulada";
export type NivelAlerta = "Bajo" | "Agotado";

export interface Pagina<T> {
  items: T[];
  pagina: number;
  tamanoPagina: number;
  total: number;
}

export interface VentaResumen {
  id: string;
  numero: string;
  estado: EstadoVenta;
  fecha: string;
  clienteNombre: string | null;
  total: number;
  cantidadLineas: number;
  vendedorNombre?: string | null;
  metodos?: MetodoPago[] | null;
  /** Suma de los descuentos de la venta, en pesos. */
  descuento: number;
}

/** GET /api/ventas (historial) */
export interface ListadoVentas {
  completadas: number;
  total: number;
  anuladas: number;
  ventas: Pagina<VentaResumen>;
}

export interface AlertaDeStock {
  varianteId: string;
  sku: string;
  producto: string;
  stockActual: number;
  stockMinimo: number;
  faltante: number;
  nivel: NivelAlerta;
}

// ---------- Dashboard (GET /api/dashboard) ----------

export interface IndicadorDeVentas {
  cantidad: number;
  total: number;
  ticketPromedio: number;
  utilidad: number;
  margenPorcentaje: number;
}

export interface VentaDiaria {
  fecha: string;
  cantidad: number;
  total: number;
}

export interface ProductoMasVendido {
  varianteId: string;
  sku: string;
  descripcion: string;
  cantidad: number;
  total: number;
}

export interface VentasPorMetodo {
  metodo: MetodoPago;
  pagos: number;
  monto: number;
}

export interface ResumenDeInventario {
  valorTotal: number;
  unidades: number;
  productosConStock: number;
  agotados: number;
  bajos: number;
  lotesPorVencer: number;
  alertasPrincipales: AlertaDeStock[];
}

export interface ResumenDashboard {
  fecha: string;
  zonaHoraria: string;
  hoy: IndicadorDeVentas;
  ayer: IndicadorDeVentas;
  mesActual: IndicadorDeVentas;
  mesAnteriorAlMismoDia: IndicadorDeVentas;
  variacionMesPorcentaje: number | null;
  ventasPorDia: VentaDiaria[];
  productosMasVendidosDelMes: ProductoMasVendido[];
  ventasDelMesPorMetodoDePago: VentasPorMetodo[];
  ultimasVentas: VentaResumen[];
  inventario: ResumenDeInventario;
  obsequiosDelMes: number;
  cartera: { totalPorCobrar: number; clientesConDeuda: number };
  gastosDelMes: number;
  utilidadNetaDelMes: number;
}

// ---------- Punto de venta ----------

export interface AlmacenDto {
  id: string;
  codigo: string;
  nombre: string;
  direccion: string | null;
  esPrincipal: boolean;
  activo: boolean;
}

/** GET /api/ventas/productos */
export interface ProductoVenta {
  varianteId: string;
  sku: string;
  nombre: string;
  codigoBarras: string | null;
  precio: number;
  manejaInventario: boolean;
  manejaLotes: boolean;
  esObsequiable: boolean;
  /** Unidades que suma un escaneo (1, o el factor si es el código de una caja/bulto). */
  cantidadPorEscaneo: number;
  coincidenciaExacta: boolean;
  /** null si el producto no maneja inventario. */
  disponible: number | null;
}

export interface ClienteResumen {
  id: string;
  nombre: string;
  documento: string | null;
  telefono: string | null;
  esGeneral: boolean;
  activo: boolean;
  cupoCredito: number;
  saldoDeuda: number;
  saldoPuntos: number;
}

export interface ConfiguracionVentas {
  puntosActivo: boolean;
  montoBasePuntos: number;
  puntosPorMontoBase: number;
  valorPunto: number;
  nombreComercial: string;
  nit: string | null;
  direccion: string | null;
  telefono: string | null;
  mensajePie: string | null;
  anchoTirillaMm: 58 | 80;
  tiendaWhatsapp: string | null;
  /** null = el domicilio nunca es gratis. */
  domicilioGratisSobre: number | null;
}

// ---------- Pedidos de la tienda en línea ----------

export type EstadoPedido = "Nuevo" | "Confirmado" | "EnCamino" | "Entregado" | "Cancelado";

/** GET /api/pedidos */
export interface PedidoResumen {
  id: string;
  numero: string;
  fecha: string;
  estado: EstadoPedido;
  clienteNombre: string;
  celular: string;
  ciudad: string;
  barrio: string;
  unidades: number;
  subtotal: number;
  /** null = por confirmar; 0 = gratis. */
  domicilio: number | null;
  cobrado: boolean;
}

export interface PedidoLinea {
  id: string;
  varianteId: string;
  sku: string;
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  total: number;
  /** Stock actual; null si no aplica. */
  disponible: number | null;
}

/** GET /api/pedidos/{id} */
export interface Pedido {
  id: string;
  numero: string;
  fecha: string;
  estado: EstadoPedido;
  clienteNombre: string;
  celular: string;
  ciudad: string;
  direccion: string;
  complemento: string | null;
  barrio: string;
  observacion: string | null;
  formaPago: MetodoPago;
  subtotal: number;
  domicilio: number | null;
  ventaId: string | null;
  ventaNumero: string | null;
  cobradoEn: string | null;
  motivoCancelacion: string | null;
  lineas: PedidoLinea[];
  clientes: {
    vinculado: ClienteResumen | null;
    /** Sin vinculado: registrados con el mismo celular. */
    coincidencias: ClienteResumen[];
    /** Nadie tiene ese celular, pero el nombre se parece. */
    mismoNombre: ClienteResumen[];
  };
}

export interface LineaVentaRequest {
  varianteId: string;
  cantidad: number;
  precioUnitario?: number;
  esObsequio?: boolean;
  /** Descuento de 0 a 100, o en pesos por unidad: solo uno de los dos. */
  descuentoPorcentaje?: number;
  descuentoUnitario?: number;
}

export interface PagoVentaRequest {
  metodo: MetodoPago;
  monto: number;
  referencia?: string;
  recibido?: number;
}

export interface VenderRequest {
  almacenId: string;
  clienteId?: string;
  lineas: LineaVentaRequest[];
  pagos: PagoVentaRequest[];
  observacion?: string;
}

export interface VentaRegistrada {
  id: string;
  numero: string;
  total: number;
  alertas: AlertaDeStock[];
  cambio: number;
  puntosGanados: number;
  puntosRedimidos: number;
  descuento: number;
}

export interface VentaLinea {
  varianteId: string;
  sku: string;
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  /** 0 si el descuento se dio en pesos. */
  descuentoPorcentaje: number;
  impuestoPorcentaje: number;
  subtotal: number;
  descuento: number;
  impuesto: number;
  total: number;
  esObsequio: boolean;
}

export interface VentaPago {
  metodo: MetodoPago;
  monto: number;
  referencia: string | null;
  recibido: number | null;
  cambio: number;
}

/** GET /api/ventas/{id} */
export interface VentaDetalle {
  id: string;
  numero: string;
  estado: EstadoVenta;
  fecha: string;
  almacenId: string;
  clienteNombre: string | null;
  clienteDocumento: string | null;
  observacion: string | null;
  subtotal: number;
  descuento: number;
  impuesto: number;
  total: number;
  motivoAnulacion: string | null;
  anuladaEn: string | null;
  lineas: VentaLinea[];
  pagos: VentaPago[];
  clienteId: string | null;
  puntosGanados: number;
  puntosRedimidos: number;
  clienteSaldoPuntos: number | null;
  clienteSaldoDeuda: number | null;
  vendedorNombre: string | null;
}

// ---------- Caja ----------

export type EstadoCaja = "Abierta" | "Cerrada";
export type TipoMovimientoCaja =
  | "Venta"
  | "AnulacionVenta"
  | "Abono"
  | "AnulacionAbono"
  | "Gasto"
  | "AnulacionGasto"
  | "Ingreso"
  | "Retiro";

export interface TotalPorMetodo {
  metodo: MetodoPago;
  cantidad: number;
  monto: number;
}

export interface ResumenCaja {
  id: string;
  numero: string;
  estado: EstadoCaja;
  abiertaEn: string;
  abiertaPor: string | null;
  observacionApertura: string | null;
  montoInicial: number;
  ventasEfectivo: number;
  abonosEfectivo: number;
  gastosEfectivo: number;
  ingresos: number;
  retiros: number;
  ajustesPorAnulaciones: number;
  efectivoEsperado: number;
  cantidadVentas: number;
  ventasPorMetodo: TotalPorMetodo[];
  abonosPorMetodo: TotalPorMetodo[];
  cerradaEn: string | null;
  cerradaPor: string | null;
  efectivoContado: number | null;
  diferencia: number | null;
  observacionCierre: string | null;
}

export interface SesionCajaResumen {
  id: string;
  numero: string;
  estado: EstadoCaja;
  abiertaEn: string;
  abiertaPor: string | null;
  cerradaEn: string | null;
  cerradaPor: string | null;
  montoInicial: number;
  efectivoEsperado: number | null;
  efectivoContado: number | null;
  diferencia: number | null;
}

export interface MovimientoCaja {
  id: string;
  fecha: string;
  tipo: TipoMovimientoCaja;
  /** + entra al cajón, − sale */
  monto: number;
  documento: string | null;
  documentoId: string | null;
  descripcion: string | null;
}

/** GET /api/caja/sesiones/{id} */
export interface DetalleSesionCaja {
  resumen: ResumenCaja;
  movimientos: MovimientoCaja[];
}

/** GET /api/caja/actual */
export interface EstadoCajaDto {
  abierta: boolean;
  resumen: ResumenCaja | null;
}

// ---------- Clientes y abonos ----------

/** GET /api/clientes/{id} */
export interface ClienteDetalle {
  id: string;
  nombre: string;
  documento: string | null;
  telefono: string | null;
  direccion: string | null;
  complementoDireccion: string | null;
  email: string | null;
  notas: string | null;
  esGeneral: boolean;
  activo: boolean;
  cupoCredito: number;
  saldoDeuda: number;
  cupoDisponible: number;
  saldoPuntos: number;
  valorPuntosEnPesos: number;
  creadoEn: string;
}

export type TipoMovimientoCliente = "Venta" | "AnulacionVenta" | "Abono" | "AnulacionAbono";

export interface MovimientoCliente {
  id: string;
  fecha: string;
  tipo: TipoMovimientoCliente;
  documento: string;
  ventaId: string | null;
  abonoId: string | null;
  /** + aumenta la deuda, − la reduce */
  deuda: number;
  /** + ganados, − usados o reversados */
  puntos: number;
  saldoDeuda: number;
  saldoPuntos: number;
}

export interface AbonoRegistrado {
  id: string;
  numero: string;
  monto: number;
  puntosGanados: number;
  saldoDeuda: number;
  saldoPuntos: number;
}

/** GET /api/abonos/{id} */
export interface AbonoDetalle {
  id: string;
  numero: string;
  fecha: string;
  clienteId: string;
  clienteNombre: string;
  clienteDocumento: string | null;
  monto: number;
  metodo: MetodoPago;
  referencia: string | null;
  observacion: string | null;
  puntosGanados: number;
  estado: "Activo" | "Anulado";
  motivoAnulacion: string | null;
  saldoDeudaDespues: number;
  saldoPuntosDespues: number;
}

export interface ResumenCartera {
  totalPorCobrar: number;
  clientesConDeuda: number;
}

// ---------- Gastos ----------

export interface CategoriaGasto {
  id: string;
  nombre: string;
  activo: boolean;
}

export interface Gasto {
  id: string;
  numero: string;
  fecha: string;
  categoriaId: string;
  categoria: string;
  descripcion: string;
  monto: number;
  metodo: MetodoPago;
  referencia: string | null;
  proveedor: string | null;
  registradoPor: string | null;
  estado: "Activo" | "Anulado";
  motivoAnulacion: string | null;
  creadoEn: string;
}

/** GET /api/gastos */
export interface ListadoGastos {
  total: number;
  gastos: Pagina<Gasto>;
}

// ---------- Catálogo ----------

export type TipoProducto = "Bien" | "Servicio" | "Combo";

/** GET /api/catalogo/productos */
export interface ProductoResumen {
  id: string;
  nombre: string;
  sku: string;
  tipo: TipoProducto;
  precioBase: number;
  activo: boolean;
  varianteId: string;
  codigoBarras: string | null;
  costoEstandar: number;
  stockMinimo: number;
  categoriaId: string | null;
  categoria: string | null;
  unidadBaseId: string;
  manejaInventario: boolean;
  manejaLotes: boolean;
  descripcion: string | null;
  visibleEnTienda: boolean;
  /** Puede ser relativa a la API: mostrarla con urlDeImagen(). */
  imagenUrl: string | null;
}

export interface Categoria {
  id: string;
  codigo: string;
  nombre: string;
  categoriaPadreId: string | null;
  esParaObsequios: boolean;
  activo: boolean;
}

export interface UnidadMedida {
  id: string;
  codigo: string;
  nombre: string;
  permiteDecimales: boolean;
  activo: boolean;
}

// ---------- Inventario ----------

export interface Existencia {
  almacenId: string;
  almacen: string;
  varianteId: string;
  sku: string;
  producto: string;
  loteId: string | null;
  lote: string | null;
  fechaVencimiento: string | null;
  cantidad: number;
  reservada: number;
  disponible: number;
  costoPromedio: number;
  valorTotal: number;
}

export interface MovimientoKardex {
  secuencia: number;
  fecha: string;
  almacenId: string;
  loteId: string | null;
  lote: string | null;
  movimientoId: string;
  numero: string;
  tipo: string;
  cantidad: number;
  costoUnitario: number;
  saldoCantidad: number;
  costoPromedio: number;
  saldoValor: number;
}

/** GET /api/inventario/alertas-stock */
export interface AlertasStock {
  agotados: number;
  bajos: number;
  alertas: Pagina<AlertaDeStock>;
}

// ---------- Usuarios ----------

/** GET /api/identidad/usuarios */
export interface UsuarioAdmin {
  id: string;
  nombreUsuario: string;
  email: string | null;
  nombreCompleto: string;
  activo: boolean;
  ultimoAcceso: string | null;
  roles: string[];
  bloqueadoHasta: string | null;
}

/** GET /api/identidad/roles */
export interface RolDto {
  id: string;
  nombre: string;
  descripcion: string | null;
  esSistema: boolean;
  permisos: string[];
}
