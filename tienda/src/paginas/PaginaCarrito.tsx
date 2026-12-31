import { ShoppingBag } from "lucide-react";
import { Link } from "react-router";
import { mensajeDeError } from "../api/cliente";
import { useInfoTienda } from "../api/tienda";
import { cambiarCantidad } from "../carrito/almacen";
import { useCarrito } from "../carrito/useCarrito";
import { formatearPesos } from "../formato";
import { Aviso } from "../ui/Aviso";
import { Boton, claseBoton } from "../ui/Boton";
import { Cantidad } from "../ui/Cantidad";
import { DomicilioGratis } from "../ui/DomicilioGratis";
import { Foto } from "../ui/Foto";
import { claseAncho } from "../ui/Plantilla";

export function PaginaCarrito() {
  const info = useInfoTienda().data;
  const carrito = useCarrito();

  if (carrito.lineas.length === 0) return <CarritoVacio />;

  return (
    <div className={`${claseAncho} pt-8`}>
      <title>Tu carrito | Minino's Pet Shop</title>
      <h1 className="text-2xl font-extrabold text-bosque-900 sm:text-3xl">Tu carrito</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
        <ul className="divide-y divide-stone-100 rounded-3xl bg-white px-4 ring-1 ring-stone-200/80 sm:px-6">
          {carrito.lineas.map((l) => (
            <li key={l.varianteId} className="flex gap-4 py-5">
              <Foto url={l.imagenUrl} nombre="" className="size-20 shrink-0 rounded-2xl ring-1 ring-stone-200/80 sm:size-24" />
              <div className="min-w-0 flex-1">
                <Link to={`/producto/${l.productoId}`} className="font-bold text-stone-800 hover:text-bosque-700">
                  {l.nombre}
                </Link>
                <p className="text-sm text-stone-600 tabular-nums">{formatearPesos(l.precio)} cada uno</p>
                {l.estado !== "disponible" ? (
                  <p className="mt-1 text-sm font-bold text-red-700">
                    {l.estado === "agotado" ? "Se agotó" : "Ya no está en la tienda"}: quítalo para continuar.
                  </p>
                ) : (
                  l.precioAnterior !== null && (
                    <p className="mt-1 text-sm font-bold text-ambar-800">
                      El precio cambió: antes {formatearPesos(l.precioAnterior)}
                    </p>
                  )
                )}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  {l.estado === "disponible" ? (
                    <Cantidad
                      valor={l.cantidad}
                      maximo={info?.cantidadMaxima ?? 50}
                      alCambiar={(n) => cambiarCantidad(l.varianteId, n)}
                      de={l.nombre}
                      permiteQuitar
                    />
                  ) : (
                    <Boton variante="secundario" className="min-h-11 text-sm" onClick={() => cambiarCantidad(l.varianteId, 0)}>
                      Quitar
                    </Boton>
                  )}
                  {l.estado !== "retirado" && (
                    <span className="text-lg font-extrabold text-stone-900 tabular-nums">{formatearPesos(l.precio * l.cantidad)}</span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="space-y-4 rounded-3xl bg-white p-5 ring-1 ring-stone-200/80 lg:sticky lg:top-28" aria-label="Resumen">
          <div className="flex items-baseline justify-between text-lg font-extrabold text-stone-900">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatearPesos(carrito.subtotal)}</span>
          </div>
          {info && <DomicilioGratis info={info} subtotal={carrito.subtotal} />}
          {carrito.error && (
            <Aviso>
              No pudimos verificar los precios. {mensajeDeError(carrito.error)}{" "}
              <button type="button" className="underline" onClick={() => void carrito.recargar()}>
                Reintentar
              </button>
            </Aviso>
          )}
          {carrito.listo && !carrito.cargando && !carrito.error ? (
            <Link to="/pedido" className={`${claseBoton.primario} w-full`}>
              Continuar con el pedido
            </Link>
          ) : (
            <Boton className="w-full" cargando={carrito.cargando} disabled>
              Continuar con el pedido
            </Boton>
          )}
          <Link to="/productos" className="flex min-h-11 items-center justify-center font-bold text-bosque-700 hover:underline">
            Seguir comprando
          </Link>
        </aside>
      </div>
    </div>
  );
}

export function CarritoVacio() {
  return (
    <div className={`${claseAncho} py-20 text-center`}>
      <title>Tu carrito | Minino's Pet Shop</title>
      <ShoppingBag className="mx-auto size-14 text-bosque-300" strokeWidth={1.5} aria-hidden />
      <h1 className="mt-4 text-2xl font-extrabold text-bosque-900 sm:text-3xl">Tu carrito está vacío</h1>
      <p className="mt-2 text-stone-600">Agrega lo que tu mascota necesita y haz tu pedido.</p>
      <Link to="/productos" className={`${claseBoton.primario} mt-6`}>
        Ver productos
      </Link>
    </div>
  );
}
