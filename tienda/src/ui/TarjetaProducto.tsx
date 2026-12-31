import { Link } from "react-router";
import type { Producto } from "../api/tienda";
import { formatearPesos } from "../formato";
import { BotonAgregar } from "../carrito/BotonAgregar";
import { Foto } from "./Foto";

export function TarjetaProducto({ producto }: { producto: Producto }) {
  const ruta = `/producto/${producto.id}`;
  const varias = producto.variantes.length > 1;

  return (
    <li className="group relative flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-stone-200/80">
      <Foto url={producto.imagenUrl} nombre="" className={producto.disponible ? "" : "opacity-50"} />
      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        <h3 className="line-clamp-3 leading-snug font-bold text-stone-800">
          {/* El enlace cubre toda la tarjeta; el botón queda por encima */}
          <Link to={ruta} className="group-hover:text-bosque-700 after:absolute after:inset-0">
            {producto.nombre}
          </Link>
        </h3>
        <p className="mt-auto pt-1 text-lg font-extrabold text-bosque-900 tabular-nums">
          {varias && <span className="text-sm font-semibold text-stone-500">Desde </span>}
          {formatearPesos(producto.precio)}
        </p>
        <div className="relative mt-1">
          {!producto.disponible ? (
            <p className="flex min-h-11 items-center justify-center rounded-full bg-stone-100 text-sm font-bold text-stone-600">Agotado</p>
          ) : varias ? (
            <Link
              to={ruta}
              className="flex min-h-11 items-center justify-center rounded-full text-sm font-extrabold text-bosque-800 ring-1 ring-bosque-300 hover:bg-bosque-50"
            >
              Ver opciones
            </Link>
          ) : (
            <BotonAgregar producto={producto} variante={producto.variantes[0]} className="min-h-11 w-full px-3 text-sm" />
          )}
        </div>
      </div>
    </li>
  );
}

export const claseCuadricula = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4";

export function CuadriculaCargando({ cantidad = 8 }: { cantidad?: number }) {
  return (
    <div className={claseCuadricula} role="status" aria-label="Cargando productos">
      {Array.from({ length: cantidad }, (_, i) => (
        <div key={i} className="aspect-[3/5] animate-pulse rounded-2xl bg-stone-200/60" />
      ))}
    </div>
  );
}
