import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bike, ChevronLeft, MessageCircle } from "lucide-react";
import { Link, useParams } from "react-router";
import { ApiError, mensajeDeError } from "../api/cliente";
import { opcionesProducto, useInfoTienda, type Producto } from "../api/tienda";
import { nombreCompleto, useLineas } from "../carrito/almacen";
import { BotonAgregar } from "../carrito/BotonAgregar";
import { enlaceWhatsapp, enumerar, formatearPesos } from "../formato";
import { Aviso } from "../ui/Aviso";
import { Cantidad } from "../ui/Cantidad";
import { claseBoton } from "../ui/Boton";
import { Foto } from "../ui/Foto";
import { claseAncho } from "../ui/Plantilla";
import { PaginaNoEncontrada } from "./PaginaNoEncontrada";

export function PaginaProducto() {
  const { id = "" } = useParams();
  const consulta = useQuery(opcionesProducto(id));

  if (consulta.data) return <Detalle key={id} producto={consulta.data} />;
  // 400 y 401 también: así responde la API si el enlace está mal escrito
  if (consulta.error instanceof ApiError && [400, 401, 404].includes(consulta.error.estado))
    return <PaginaNoEncontrada titulo="Este producto ya no está en la tienda" />;

  return (
    <div className={`${claseAncho} pt-8`}>
      {consulta.error ? (
        <Aviso>{mensajeDeError(consulta.error)}</Aviso>
      ) : (
        <div className="grid animate-pulse gap-8 md:grid-cols-2" role="status" aria-label="Cargando producto">
          <div className="aspect-square rounded-3xl bg-stone-200/60" />
          <div className="h-48 rounded-3xl bg-stone-200/60" />
        </div>
      )}
    </div>
  );
}

function Detalle({ producto }: { producto: Producto }) {
  const info = useInfoTienda().data;
  const lineas = useLineas();
  const [varianteId, setVarianteId] = useState(() => (producto.variantes.find((v) => v.disponible) ?? producto.variantes[0]).id);
  const [cantidad, setCantidad] = useState(1);
  // La elegida pudo salir de la tienda mientras la página estaba abierta
  const variante = producto.variantes.find((v) => v.id === varianteId) ?? producto.variantes[0];
  const enCarrito = lineas.find((l) => l.varianteId === variante.id)?.cantidad ?? 0;

  return (
    <div className={`${claseAncho} pt-6`}>
      <title>{`${producto.nombre} | Minino's Pet Shop`}</title>
      <Link
        to={producto.categoriaId ? `/productos?categoria=${producto.categoriaId}` : "/productos"}
        className="inline-flex min-h-11 items-center gap-1 font-bold text-bosque-700 hover:underline"
      >
        <ChevronLeft className="size-5" aria-hidden /> {producto.categoria ?? "Todos los productos"}
      </Link>

      <div className="mt-2 grid gap-8 md:grid-cols-2 lg:gap-12">
        <Foto url={producto.imagenUrl} nombre={producto.nombre} prioridad className="rounded-3xl ring-1 ring-stone-200/80" />

        <div>
          <h1 className="text-2xl leading-tight font-extrabold text-balance text-stone-900 sm:text-3xl">{producto.nombre}</h1>
          <p className="mt-3 text-3xl font-extrabold text-bosque-800 tabular-nums">{formatearPesos(variante.precio)}</p>

          {producto.variantes.length > 1 && (
            <fieldset className="mt-6">
              <legend className="font-bold text-stone-800">Elige una opción</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {producto.variantes.map((v) => (
                  <label
                    key={v.id}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-white px-4 font-bold text-stone-800 ring-1 ring-stone-300 has-checked:bg-bosque-700 has-checked:text-white has-checked:ring-bosque-700 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-bosque-600"
                  >
                    <input
                      type="radio"
                      name="variante"
                      value={v.id}
                      checked={v.id === variante.id}
                      onChange={() => setVarianteId(v.id)}
                      className="sr-only"
                    />
                    {v.nombre ?? producto.nombre}
                    {!v.disponible && <span className="text-sm font-semibold opacity-80">Agotado</span>}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {variante.disponible ? (
            <>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Cantidad valor={cantidad} maximo={info?.cantidadMaxima ?? 50} alCambiar={setCantidad} de={producto.nombre} />
                <BotonAgregar producto={producto} variante={variante} cantidad={cantidad} className="min-w-48 flex-1" />
              </div>
              {enCarrito > 0 && (
                <Link to="/carrito" className={`${claseBoton.secundario} mt-3 w-full`}>
                  Ver carrito ({enCarrito} de este producto)
                </Link>
              )}
            </>
          ) : (
            <div className="mt-6 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
              <p className="font-bold text-stone-800">Está agotado por ahora.</p>
              {info?.whatsapp && (
                <a
                  href={enlaceWhatsapp(info.whatsapp, `Hola, ¿cuándo vuelven a tener ${nombreCompleto(producto, variante)}?`)}
                  target="_blank"
                  rel="noreferrer"
                  className={`${claseBoton.secundario} mt-3`}
                >
                  <MessageCircle className="size-5" aria-hidden /> Preguntar por WhatsApp
                </a>
              )}
            </div>
          )}

          {info && (
            <p className="mt-6 flex items-start gap-2 text-stone-600">
              <Bike className="mt-0.5 size-5 shrink-0 text-bosque-700" aria-hidden />
              <span>
                Domicilio en {enumerar(info.ciudades)}
                {info.domicilioGratisSobre !== null && `, gratis en compras de más de ${formatearPesos(info.domicilioGratisSobre)}`}.
              </span>
            </p>
          )}
          {producto.descripcion && (
            <div className="mt-6 border-t border-stone-200 pt-6">
              <h2 className="font-extrabold text-stone-900">Descripción</h2>
              <p className="mt-2 max-w-prose leading-relaxed whitespace-pre-line text-stone-700">{producto.descripcion}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
