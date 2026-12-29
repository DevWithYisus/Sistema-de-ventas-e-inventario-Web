import { useState, type FormEvent } from "react";
import { Boton } from "../../ui/Boton";
import { Dinero, Etiqueta, Texto } from "../../ui/Campos";
import { Modal } from "../../ui/Modal";
import { formatearNumero, formatearPesos } from "../../utils/formato";
import { descuentoLinea, subtotalLinea, totalLinea, type DescuentoLinea, type LineaCarrito } from "./carrito";

interface Props {
  linea: LineaCarrito;
  alCerrar: () => void;
  /** Null quita el descuento. */
  alAplicar: (descuento: DescuentoLinea | null) => void;
}

const tipos = [
  ["porcentaje", "Porcentaje (%)"],
  ["pesos", "Pesos por unidad ($)"],
] as const;

/** Descuento de un producto del carrito, en porcentaje o en pesos por cada unidad. Se monta al abrir: empieza con el que ya tenga. */
export function ModalDescuento({ linea, alCerrar, alAplicar }: Props) {
  const actual = linea.descuento;
  const [tipo, setTipo] = useState<DescuentoLinea["tipo"]>(actual?.tipo ?? "porcentaje");
  const [porcentaje, setPorcentaje] = useState(actual?.tipo === "porcentaje" ? String(actual.valor).replace(".", ",") : "");
  const [pesos, setPesos] = useState<number | null>(actual?.tipo === "pesos" ? actual.valor : null);

  const valor = tipo === "porcentaje" ? Number(porcentaje.replace(",", ".")) : (pesos ?? 0);
  const maximo = tipo === "porcentaje" ? 100 : linea.precio;
  const excede = valor > maximo;
  const valido = valor > 0 && !excede;
  const vistaPrevia: LineaCarrito = { ...linea, descuento: valido ? { tipo, valor } : null };

  function alEnviar(e: FormEvent) {
    e.preventDefault();
    if (valido) alAplicar({ tipo, valor });
  }

  return (
    <Modal
      abierto
      alCerrar={alCerrar}
      titulo="Descuento"
      descripcion={`${linea.nombre} · ${formatearNumero(linea.cantidad)} × ${formatearPesos(linea.precio)}`}
      pie={
        <>
          {linea.descuento && (
            <Boton variante="fantasma" onClick={() => alAplicar(null)} className="mr-auto">
              Quitar descuento
            </Boton>
          )}
          <Boton variante="secundario" onClick={alCerrar}>
            Cancelar
          </Boton>
          <Boton type="submit" form="form-descuento" disabled={!valido}>
            Aplicar (Enter)
          </Boton>
        </>
      }
    >
      <form id="form-descuento" onSubmit={alEnviar} className="space-y-4">
        <div className="grid grid-cols-2 rounded-xl bg-stone-100 p-1" role="group" aria-label="Tipo de descuento">
          {tipos.map(([opcion, etiqueta]) => (
            <button
              key={opcion}
              type="button"
              aria-pressed={tipo === opcion}
              onClick={() => setTipo(opcion)}
              className={`rounded-lg px-3 py-2 text-sm font-bold ${
                tipo === opcion ? "bg-white text-bosque-800 shadow-sm" : "text-stone-600 hover:text-stone-900"
              }`}
            >
              {etiqueta}
            </button>
          ))}
        </div>

        <div>
          <Etiqueta htmlFor="valor-descuento">{tipo === "porcentaje" ? "Porcentaje" : "Descuento a cada unidad"}</Etiqueta>
          {tipo === "porcentaje" ? (
            <Texto
              key="porcentaje"
              id="valor-descuento"
              value={porcentaje}
              onChange={(e) => {
                // Hasta 3 enteros y 2 decimales, con coma o punto
                if (/^\d{0,3}([.,]\d{0,2})?$/.test(e.target.value)) setPorcentaje(e.target.value);
              }}
              onFocus={(e) => e.target.select()}
              inputMode="decimal"
              autoComplete="off"
              placeholder="10"
              className="min-h-14 text-right text-2xl font-bold tabular-nums"
              data-autofoco
            />
          ) : (
            <Dinero
              key="pesos"
              id="valor-descuento"
              valor={pesos}
              alCambiar={setPesos}
              placeholder="2.000"
              className="min-h-14 text-2xl"
              data-autofoco
            />
          )}
          {excede && (
            <p className="mt-1.5 text-sm font-semibold text-red-700">
              {tipo === "porcentaje"
                ? "El descuento no puede pasar de 100 %."
                : `El descuento no puede pasar del precio (${formatearPesos(linea.precio)}).`}
            </p>
          )}
        </div>

        <dl className="space-y-1.5 rounded-xl bg-stone-50 px-4 py-3 text-sm tabular-nums">
          <div className="flex justify-between text-stone-600">
            <dt>Subtotal</dt>
            <dd>{formatearPesos(subtotalLinea(vistaPrevia))}</dd>
          </div>
          <div className="flex justify-between text-bosque-700">
            <dt>Descuento</dt>
            <dd className="font-bold">− {formatearPesos(descuentoLinea(vistaPrevia))}</dd>
          </div>
          <div className="flex justify-between border-t border-stone-200 pt-1.5 text-base font-extrabold text-stone-900">
            <dt>Queda en</dt>
            <dd>{formatearPesos(totalLinea(vistaPrevia))}</dd>
          </div>
        </dl>
      </form>
    </Modal>
  );
}
