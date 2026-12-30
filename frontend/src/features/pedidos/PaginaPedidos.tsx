import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { mensajeDeError } from "../../api/cliente";
import { Alerta } from "../../ui/Alerta";
import { Boton } from "../../ui/Boton";
import { Texto } from "../../ui/Campos";
import { Esqueleto } from "../../ui/Esqueleto";
import { Tarjeta } from "../../ui/Tarjeta";
import { formatearFechaHora, formatearNumero, formatearPesos } from "../../utils/formato";
import { TAMANO_PEDIDOS, usePedidos, type FiltrosPedidos, type VistaPedidos } from "./api";
import { colorEstado, etiquetaEstado } from "./estados";
import { ModalPedido } from "./ModalPedido";

const vistas: [VistaPedidos, string][] = [
  ["pendientes", "Pendientes"],
  ["Nuevo", "Nuevos"],
  ["Confirmado", "Confirmados"],
  ["EnCamino", "En camino"],
  ["Entregado", "Entregados"],
  ["Cancelado", "Cancelados"],
  ["todos", "Todos"],
];

export function PaginaPedidos() {
  const [texto, setTexto] = useState("");
  const [filtros, setFiltros] = useState<FiltrosPedidos>({ vista: "pendientes", busqueda: "", pagina: 1 });
  const [abierto, setAbierto] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setFiltros((f) => (f.busqueda === texto ? f : { ...f, busqueda: texto, pagina: 1 })), 300);
    return () => clearTimeout(t);
  }, [texto]);

  const lista = usePedidos(filtros);
  const pedidos = lista.data?.items ?? [];
  const total = lista.data?.total ?? 0;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold text-stone-900 sm:text-3xl">Pedidos</h1>
        <p className="mt-1 text-stone-600">Lo que piden los clientes en la tienda en línea. Se vuelve venta al cobrarlo.</p>
      </header>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" aria-hidden />
          <Texto
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Buscar por número, nombre o celular"
            aria-label="Buscar pedidos"
            className="pl-9"
          />
        </div>
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-stone-200/60 p-1" role="radiogroup" aria-label="Estado">
          {vistas.map(([vista, etiqueta]) => (
            <button
              key={vista}
              type="button"
              role="radio"
              aria-checked={filtros.vista === vista}
              onClick={() => setFiltros((f) => ({ ...f, vista, pagina: 1 }))}
              className={`shrink-0 rounded-lg px-3 py-2 text-sm font-bold ${
                filtros.vista === vista ? "bg-white text-bosque-800 shadow-sm" : "text-stone-600"
              }`}
            >
              {etiqueta}
            </button>
          ))}
        </div>
      </div>

      {lista.error && <Alerta>No se pudieron cargar los pedidos. {mensajeDeError(lista.error)}</Alerta>}

      <Tarjeta relleno={false}>
        {lista.isPending ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }, (_, i) => (
              <Esqueleto key={i} className="h-16" />
            ))}
          </div>
        ) : pedidos.length === 0 ? (
          <p className="px-6 py-14 text-center text-stone-500">
            {filtros.busqueda
              ? "Ningún pedido coincide con la búsqueda."
              : filtros.vista === "pendientes"
                ? "No hay pedidos pendientes."
                : "No hay pedidos aquí."}
          </p>
        ) : (
          <ul className={`divide-y divide-stone-100 ${lista.isPlaceholderData ? "opacity-60" : ""}`}>
            {pedidos.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => setAbierto(p.id)}
                  className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 text-left hover:bg-crema-50"
                >
                  <span className="min-w-0 flex-1 basis-56">
                    <span className="font-bold text-stone-900">{p.clienteNombre}</span>
                    <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-bold ${colorEstado[p.estado]}`}>
                      {etiquetaEstado[p.estado]}
                    </span>
                    {p.cobrado && (
                      <span className="ml-1 rounded-full bg-bosque-50 px-2 py-0.5 text-xs font-bold text-bosque-800">Pagado</span>
                    )}
                    <span className="block text-sm text-stone-500">
                      {p.numero} · {formatearFechaHora(p.fecha)} · {p.barrio}, {p.ciudad}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-bold text-stone-900 tabular-nums">{formatearPesos(p.subtotal + (p.domicilio ?? 0))}</span>
                    <span className="block text-xs text-stone-500">
                      {p.unidades} {p.unidades === 1 ? "unidad" : "unidades"}
                      {p.domicilio === null && p.estado !== "Cancelado" ? " · domicilio por confirmar" : ""}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {total > TAMANO_PEDIDOS && (
          <footer className="flex items-center justify-between gap-3 border-t border-stone-100 px-5 py-3 text-sm text-stone-600">
            <span className="tabular-nums">
              {formatearNumero(total)} pedidos · página {filtros.pagina} de {Math.ceil(total / TAMANO_PEDIDOS)}
            </span>
            <div className="flex gap-2">
              <Boton
                variante="secundario"
                className="min-h-9 px-3"
                disabled={filtros.pagina <= 1}
                onClick={() => setFiltros((f) => ({ ...f, pagina: f.pagina - 1 }))}
                aria-label="Página anterior"
              >
                <ChevronLeft className="size-4" aria-hidden />
              </Boton>
              <Boton
                variante="secundario"
                className="min-h-9 px-3"
                disabled={filtros.pagina * TAMANO_PEDIDOS >= total}
                onClick={() => setFiltros((f) => ({ ...f, pagina: f.pagina + 1 }))}
                aria-label="Página siguiente"
              >
                <ChevronRight className="size-4" aria-hidden />
              </Boton>
            </div>
          </footer>
        )}
      </Tarjeta>

      <ModalPedido pedidoId={abierto} alCerrar={() => setAbierto(null)} />
    </div>
  );
}
