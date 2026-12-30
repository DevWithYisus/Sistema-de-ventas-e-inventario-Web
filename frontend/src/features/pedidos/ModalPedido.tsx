import { useEffect, useState, type FormEvent } from "react";
import { MapPin, MessageCircle, Minus, Plus, Trash2, UserRound, Wallet } from "lucide-react";
import { mensajeDeError } from "../../api/cliente";
import type { EstadoPedido, Pedido, VentaRegistrada } from "../../api/tipos";
import { useAuth } from "../../auth/AuthContext";
import { Permisos } from "../../auth/permisos";
import { Alerta } from "../../ui/Alerta";
import { Boton } from "../../ui/Boton";
import { AreaTexto, Dinero, Etiqueta } from "../../ui/Campos";
import { Esqueleto } from "../../ui/Esqueleto";
import { Modal } from "../../ui/Modal";
import { formatearFechaHoraLarga, formatearNumero, formatearPesos } from "../../utils/formato";
import { etiquetaMetodo } from "../../utils/metodosPago";
import { useEstadoCaja } from "../caja/api";
import { useAlmacenElegido } from "../pos/almacenElegido";
import { useAlmacenes, useConfiguracionVentas } from "../pos/api";
import { ModalCliente } from "../pos/ModalCliente";
import { ModalCobro } from "../pos/ModalCobro";
import { ModalVentaExitosa } from "../pos/ModalVentaExitosa";
import { useImpresionTirilla } from "../pos/Tirilla";
import { useCambiarPedido, useCobrarPedido, usePedido } from "./api";
import { colorEstado, enlaceWhatsapp, etiquetaEstado, mensajeWhatsapp } from "./estados";

const siguienteEstado: Partial<Record<EstadoPedido, { estado: EstadoPedido; texto: string }>> = {
  Nuevo: { estado: "Confirmado", texto: "Confirmar pedido" },
  Confirmado: { estado: "EnCamino", texto: "Marcar en camino" },
  EnCamino: { estado: "Entregado", texto: "Marcar entregado" },
};

export function ModalPedido({ pedidoId, alCerrar }: { pedidoId: string | null; alCerrar: () => void }) {
  const { tienePermiso } = useAuth();
  const puedeVender = tienePermiso(Permisos.VentasVender);
  const consulta = usePedido(pedidoId);
  const cambiar = useCambiarPedido();
  const cobrar = useCobrarPedido();
  const configuracion = useConfiguracionVentas();
  const impresion = useImpresionTirilla(configuracion.data);
  const almacenes = useAlmacenes();
  const [almacenId] = useAlmacenElegido(almacenes.data);
  const caja = useEstadoCaja();

  const [cancelando, setCancelando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [cobrando, setCobrando] = useState(false);
  const [buscandoCliente, setBuscandoCliente] = useState(false);
  // null = sin tocar: marcada, salvo que ya haya un cliente con ese nombre
  const [eleccionGuardar, setGuardarCliente] = useState<boolean | null>(null);
  const [venta, setVenta] = useState<VentaRegistrada | null>(null);

  useEffect(() => {
    setCancelando(false);
    setMotivo("");
    setCobrando(false);
    setBuscandoCliente(false);
    setGuardarCliente(null);
    cambiar.reset();
    cobrar.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedidoId]);

  const p = consulta.data;
  const cobrado = !!p?.ventaId;
  const terminado = p?.estado === "Entregado" || p?.estado === "Cancelado";
  const editable = !!p && !cobrado && !terminado;
  const siguiente = p ? siguienteEstado[p.estado] : undefined;
  const cobrable = editable && p.estado !== "Nuevo" && p.domicilio !== null;
  // Solo se ofrece guardarlo si nadie tiene ese celular; si alguien lo tiene, se sugiere vincularlo
  const puedeGuardarCliente =
    p?.estado === "Nuevo" &&
    !p.clientes.vinculado &&
    p.clientes.coincidencias.length === 0 &&
    tienePermiso(Permisos.ClientesEscribir);
  const guardarCliente = eleccionGuardar ?? p?.clientes.mismoNombre.length === 0;
  const vincular = (clienteId: string | null) => p && cambiar.mutate({ id: p.id, cambio: { tipo: "cliente", clienteId } });
  const cajaAbierta = caja.data?.abierta === true;

  function cancelar(e: FormEvent) {
    e.preventDefault();
    if (!p || !motivo.trim()) return;
    cambiar.mutate(
      { id: p.id, cambio: { tipo: "estado", estado: "Cancelado", motivo: motivo.trim() } },
      { onSuccess: () => setCancelando(false) },
    );
  }

  const pie = !p ? undefined : cancelando ? (
    <>
      <Boton variante="secundario" onClick={() => setCancelando(false)} disabled={cambiar.isPending}>
        Volver
      </Boton>
      <Boton type="submit" form="form-cancelar-pedido" cargando={cambiar.isPending} disabled={!motivo.trim()}>
        Cancelar pedido
      </Boton>
    </>
  ) : (
    <>
      {editable && (
        <Boton variante="fantasma" onClick={() => setCancelando(true)} disabled={cambiar.isPending} className="mr-auto">
          Cancelar pedido
        </Boton>
      )}
      {cobrable && puedeVender && (
        <Boton
          variante={p.estado === "EnCamino" ? "primario" : "secundario"}
          icono={<Wallet className="size-4" aria-hidden />}
          disabled={!cajaAbierta || !almacenId || cambiar.isPending}
          title={cajaAbierta ? undefined : "Abre la caja para cobrar"}
          onClick={() => setCobrando(true)}
        >
          Cobrar
        </Boton>
      )}
      {siguiente && !(p.estado === "EnCamino" && !cobrado) && (
        <Boton
          cargando={cambiar.isPending}
          disabled={p.domicilio === null}
          onClick={() => cambiar.mutate({ id: p.id, cambio: { tipo: "estado", estado: siguiente.estado, guardarCliente: puedeGuardarCliente && guardarCliente } })}
        >
          {siguiente.texto}
        </Boton>
      )}
    </>
  );

  return (
    <>
      <Modal
        abierto={!!pedidoId && !cobrando && !venta && !buscandoCliente}
        alCerrar={alCerrar}
        bloqueado={cambiar.isPending}
        ancho="xl"
        titulo={p ? `Pedido ${p.numero}` : "Pedido"}
        descripcion={p ? formatearFechaHoraLarga(p.fecha) : undefined}
        pie={pie}
      >
        {consulta.error ? (
          <Alerta>{mensajeDeError(consulta.error)}</Alerta>
        ) : !p ? (
          <Esqueleto className="h-64" />
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-sm font-bold ${colorEstado[p.estado]}`}>{etiquetaEstado[p.estado]}</span>
              {cobrado && (
                <span className="rounded-full bg-bosque-50 px-3 py-1 text-sm font-bold text-bosque-800">Pagado · {p.ventaNumero}</span>
              )}
            </div>

            {/* Cliente y entrega */}
            <section className="flex flex-col gap-3 rounded-2xl bg-stone-50 p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 text-sm text-stone-700">
                <p className="text-base font-bold text-stone-900">{p.clienteNombre}</p>
                <p className="tabular-nums">{p.celular}</p>
                <p className="mt-1 flex gap-1.5">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-stone-400" aria-hidden />
                  <span>
                    {p.direccion}
                    {p.complemento ? `, ${p.complemento}` : ""}
                    <br />
                    {p.barrio}, {p.ciudad}
                  </span>
                </p>
                <p className="mt-1">
                  Quiere pagar con <strong>{etiquetaMetodo[p.formaPago].toLowerCase()}</strong>
                </p>
                {p.observacion && <p className="mt-2 rounded-lg bg-ambar-50 px-3 py-2 text-ambar-900">“{p.observacion}”</p>}
              </div>
              <a
                href={enlaceWhatsapp(p.celular, mensajeWhatsapp(p, configuracion.data?.nombreComercial ?? ""))}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-bosque-800 shadow-sm ring-1 ring-stone-300 hover:bg-stone-50"
              >
                <MessageCircle className="size-4" aria-hidden />
                Escribir por WhatsApp
              </a>
            </section>

            <ClienteDelPedido
              pedido={p}
              editable={editable}
              ocupado={cambiar.isPending}
              puedeBuscar={tienePermiso(Permisos.ClientesLeer)}
              alVincular={vincular}
              alActualizarCelular={
                tienePermiso(Permisos.ClientesEscribir)
                  ? () => cambiar.mutate({ id: p.id, cambio: { tipo: "celular" } })
                  : undefined
              }
              alBuscar={() => setBuscandoCliente(true)}
              guardar={puedeGuardarCliente ? guardarCliente : null}
              alCambiarGuardar={setGuardarCliente}
            />

            {/* Productos */}
            <ul className="divide-y divide-stone-100">
              {p.lineas.map((l) => {
                const falta = l.disponible !== null && l.disponible < l.cantidad;
                const cantidad = (n: number) => cambiar.mutate({ id: p.id, cambio: { tipo: "cantidad", detalleId: l.id, cantidad: n } });
                return (
                  <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="font-semibold text-stone-800">{l.descripcion}</p>
                      <p className="text-xs text-stone-500 tabular-nums">
                        {l.sku} · {formatearPesos(l.precioUnitario)} c/u
                      </p>
                      {falta && (
                        <p className="text-sm font-bold text-red-700">
                          {l.disponible! <= 0 ? "Agotado" : `Solo hay ${formatearNumero(l.disponible!)}`}
                        </p>
                      )}
                    </div>
                    {editable ? (
                      <div className="flex items-center gap-1">
                        <BotonCantidad
                          etiqueta={l.cantidad === 1 ? `Quitar ${l.descripcion}` : `Restar uno a ${l.descripcion}`}
                          disabled={cambiar.isPending || (l.cantidad === 1 && p.lineas.length === 1)}
                          onClick={() => cantidad(l.cantidad - 1)}
                        >
                          {l.cantidad === 1 ? <Trash2 className="size-4" aria-hidden /> : <Minus className="size-4" aria-hidden />}
                        </BotonCantidad>
                        <span className="w-8 text-center font-bold tabular-nums">{l.cantidad}</span>
                        <BotonCantidad
                          etiqueta={`Sumar uno a ${l.descripcion}`}
                          disabled={cambiar.isPending || l.cantidad >= 50}
                          onClick={() => cantidad(l.cantidad + 1)}
                        >
                          <Plus className="size-4" aria-hidden />
                        </BotonCantidad>
                      </div>
                    ) : (
                      <span className="text-sm text-stone-600 tabular-nums">x {l.cantidad}</span>
                    )}
                    <span className="ml-auto w-24 text-right font-bold text-stone-900 tabular-nums">{formatearPesos(l.total)}</span>
                  </li>
                );
              })}
            </ul>

            {/* Totales */}
            <div className="space-y-2 border-t border-stone-200 pt-4 text-sm">
              <Fila etiqueta="Productos" valor={formatearPesos(p.subtotal)} />
              {editable ? (
                <CampoDomicilio
                  key={`${p.id}:${p.domicilio}`}
                  pedido={p}
                  guardando={cambiar.isPending}
                  alGuardar={(valor) => cambiar.mutate({ id: p.id, cambio: { tipo: "domicilio", valor } })}
                />
              ) : (
                <Fila etiqueta="Domicilio" valor={p.domicilio === null ? "Sin definir" : p.domicilio === 0 ? "Gratis" : formatearPesos(p.domicilio)} />
              )}
              <div className="flex items-baseline justify-between text-lg font-extrabold text-stone-900">
                <span>Total</span>
                <span className="tabular-nums">{formatearPesos(p.subtotal + (p.domicilio ?? 0))}</span>
              </div>
            </div>

            {editable && p.domicilio === null && (
              <Alerta tipo="info">Acuerda el domicilio con el cliente y guárdalo para poder confirmar el pedido.</Alerta>
            )}
            {cobrable && puedeVender && !cajaAbierta && !caja.isPending && <Alerta tipo="info">Abre la caja para poder cobrar este pedido.</Alerta>}
            {p.motivoCancelacion && <Alerta tipo="info">Cancelado: {p.motivoCancelacion}</Alerta>}

            {cancelando && (
              <form id="form-cancelar-pedido" onSubmit={cancelar}>
                <Etiqueta htmlFor="motivo-pedido">¿Por qué se cancela?</Etiqueta>
                <AreaTexto id="motivo-pedido" value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={250} autoFocus />
              </form>
            )}
            {cambiar.error ? <Alerta>{mensajeDeError(cambiar.error)}</Alerta> : null}
          </div>
        )}
      </Modal>

      <ModalCliente abierto={buscandoCliente} alCerrar={() => setBuscandoCliente(false)} alElegir={(c) => vincular(c?.id ?? null)} />
      {p && (
        <ModalCobro
          abierto={cobrando}
          alCerrar={() => (setCobrando(false), cobrar.reset())}
          total={p.subtotal + (p.domicilio ?? 0)}
          descuento={0}
          cliente={p.clientes.vinculado}
          configuracion={configuracion.data}
          enviando={cobrar.isPending}
          error={cobrar.error}
          alConfirmar={(pagos) =>
            almacenId &&
            cobrar.mutate(
              { id: p.id, almacenId, pagos },
              {
                onSuccess: (v) => {
                  setCobrando(false);
                  setVenta(v);
                },
              },
            )
          }
        />
      )}
      <ModalVentaExitosa
        venta={venta}
        textoCerrar="Volver al pedido (Esc)"
        alCerrar={() => setVenta(null)}
        alImprimir={() => venta && void impresion.imprimir(venta.id)}
        imprimiendo={impresion.cargando}
        errorImpresion={impresion.error}
      />
      {impresion.areaImpresion}
    </>
  );
}

/** Cliente registrado al que se le suma la compra. Se sugiere por celular, pero decide quien atiende. */
function ClienteDelPedido({
  pedido,
  editable,
  ocupado,
  puedeBuscar,
  alVincular,
  alActualizarCelular,
  alBuscar,
  guardar,
  alCambiarGuardar,
}: {
  pedido: Pedido;
  editable: boolean;
  ocupado: boolean;
  puedeBuscar: boolean;
  alVincular: (clienteId: string | null) => void;
  /** Sin permiso para editar clientes no se ofrece. */
  alActualizarCelular?: () => void;
  alBuscar: () => void;
  /** null = no se ofrece guardarlo como cliente. */
  guardar: boolean | null;
  alCambiarGuardar: (guardar: boolean) => void;
}) {
  const { vinculado, coincidencias, mismoNombre } = pedido.clientes;
  const enlace = "text-sm font-bold text-bosque-700 hover:underline disabled:opacity-50";

  if (vinculado) {
    return (
      <div className="space-y-2 text-sm">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <UserRound className="size-4 text-bosque-700" aria-hidden />
          <span className="min-w-0 flex-1 text-stone-700">
            Cliente registrado: <strong>{vinculado.nombre}</strong> · {formatearNumero(vinculado.saldoPuntos)} puntos
          </span>
          {editable && (
            <button type="button" className={enlace} disabled={ocupado} onClick={() => alVincular(null)}>
              Desvincular
            </button>
          )}
        </div>
        {editable && alActualizarCelular && vinculado.telefono !== pedido.celular && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-ambar-50 px-4 py-3">
            <span className="min-w-0 flex-1 basis-48 text-ambar-900">
              {vinculado.telefono ? `Su ficha tiene el ${vinculado.telefono}` : "Su ficha no tiene celular"} y pidió con el {pedido.celular}.
            </span>
            <Boton variante="secundario" disabled={ocupado} onClick={alActualizarCelular}>
              Actualizar su celular
            </Boton>
          </div>
        )}
      </div>
    );
  }
  if (!editable) return null;

  return (
    <div className="space-y-2 text-sm">
      {coincidencias.map((c) => (
        <div key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-bosque-50 px-4 py-3">
          <span className="min-w-0 flex-1 basis-48 text-stone-700">
            Este celular es de <strong>{c.nombre}</strong>, cliente registrado.
            {!c.activo && " Está inactivo: actívalo en Clientes para vincularlo."}
          </span>
          {c.activo && (
            <Boton variante="secundario" disabled={ocupado} onClick={() => alVincular(c.id)}>
              Vincular
            </Boton>
          )}
        </div>
      ))}
      {mismoNombre.map((c) => (
        <div key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-ambar-50 px-4 py-3">
          <span className="min-w-0 flex-1 basis-48 text-ambar-900">
            Ya hay un cliente llamado <strong>{c.nombre}</strong> {c.telefono ? `con otro celular (${c.telefono})` : "sin celular"}. Confirma si es la
            misma persona.
          </span>
          <Boton variante="secundario" disabled={ocupado} onClick={() => alVincular(c.id)}>
            Vincular
          </Boton>
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {guardar !== null && (
          <label className="flex items-center gap-2 font-semibold text-stone-700">
            <input
              type="checkbox"
              checked={guardar}
              onChange={(e) => alCambiarGuardar(e.target.checked)}
              className="size-4 rounded accent-bosque-700"
            />
            {mismoNombre.length > 0 ? "Es otra persona: guardar como cliente nuevo" : "Guardar como cliente al confirmar"}
          </label>
        )}
        {puedeBuscar && (
          <button type="button" className={enlace} disabled={ocupado} onClick={alBuscar}>
            {coincidencias.length > 0 ? "Buscar otro cliente" : "Buscar cliente"}
          </button>
        )}
      </div>
    </div>
  );
}

function CampoDomicilio({ pedido, guardando, alGuardar }: { pedido: Pedido; guardando: boolean; alGuardar: (valor: number) => void }) {
  const [valor, setValor] = useState<number | null>(pedido.domicilio);
  const cambio = valor !== null && valor !== pedido.domicilio;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (cambio) alGuardar(valor);
      }}
      className="flex items-center justify-between gap-3"
    >
      <label htmlFor="domicilio-pedido" className="text-stone-600">
        Domicilio {pedido.domicilio === 0 && !cambio && <span className="font-bold text-bosque-700">gratis</span>}
      </label>
      <div className="flex items-center gap-2">
        {cambio && (
          <Boton type="submit" variante="secundario" cargando={guardando}>
            Guardar
          </Boton>
        )}
        <div className="w-36">
          <Dinero id="domicilio-pedido" valor={valor} alCambiar={setValor} placeholder="Por definir" />
        </div>
      </div>
    </form>
  );
}

const Fila = ({ etiqueta, valor }: { etiqueta: string; valor: string }) => (
  <div className="flex justify-between text-stone-600">
    <span>{etiqueta}</span>
    <span className="tabular-nums">{valor}</span>
  </div>
);

function BotonCantidad({ etiqueta, ...resto }: { etiqueta: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      className="flex size-9 items-center justify-center rounded-lg text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100 disabled:opacity-40"
      {...resto}
    />
  );
}
