import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { mensajeDeError } from "../api/cliente";
import { useCategorias, useInfoTienda, useProductos } from "../api/tienda";
import { enumerar } from "../formato";
import { Aviso } from "../ui/Aviso";
import { claseBoton } from "../ui/Boton";
import { claseAncho } from "../ui/Plantilla";
import { claseCuadricula, CuadriculaCargando, TarjetaProducto } from "../ui/TarjetaProducto";

const EN_INICIO = 12;

export function PaginaInicio() {
  const info = useInfoTienda().data;
  const categorias = useCategorias().data ?? [];
  const lista = useProductos("", null);
  const pagina = lista.data?.pages[0];

  return (
    <>
      <title>Minino's Pet Shop</title>

      <section className="bg-bosque-900 text-crema-50">
        <div className={`${claseAncho} flex items-center gap-8 py-10 sm:py-14`}>
          <div className="flex-1">
            <h1 className="max-w-xl text-3xl leading-tight font-extrabold text-balance sm:text-5xl">
              Lo que tu mascota necesita, hasta tu puerta
            </h1>
            <p className="mt-4 max-w-md text-lg text-bosque-100">
              Haz tu pedido aquí y te lo llevamos en {enumerar(info?.ciudades ?? ["Bogotá", "Soacha"])}. Pagas en efectivo o por
              transferencia.
            </p>
            <Link to="/productos" className={`${claseBoton.ambar} mt-6`}>
              Ver productos <ArrowRight className="size-5" aria-hidden />
            </Link>
          </div>
          <img src="/logo.webp" alt="" width={288} height={288} className="hidden size-60 md:block lg:size-72" />
        </div>
      </section>

      <div className={`${claseAncho} space-y-10 pt-8`}>
        {categorias.length > 1 && (
          <section aria-labelledby="titulo-categorias">
            <h2 id="titulo-categorias" className="text-xl font-extrabold text-bosque-900 sm:text-2xl">
              Compra por categoría
            </h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {categorias.map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/productos?categoria=${c.id}`}
                    className="inline-flex min-h-11 items-center rounded-full bg-white px-5 font-bold text-bosque-800 ring-1 ring-stone-200 hover:bg-bosque-50 hover:ring-bosque-300"
                  >
                    {c.nombre}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="titulo-productos">
          <h2 id="titulo-productos" className="text-xl font-extrabold text-bosque-900 sm:text-2xl">
            Nuestros productos
          </h2>
          <div className="mt-4">
            {lista.error && !pagina ? (
              <Aviso>{mensajeDeError(lista.error)}</Aviso>
            ) : !pagina ? (
              <CuadriculaCargando />
            ) : pagina.items.length === 0 ? (
              <p className="rounded-2xl bg-white px-6 py-12 text-center text-stone-600 ring-1 ring-stone-200/80">
                Estamos preparando la tienda. Vuelve pronto.
              </p>
            ) : (
              <>
                <ul className={claseCuadricula}>
                  {pagina.items.slice(0, EN_INICIO).map((p) => (
                    <TarjetaProducto key={p.id} producto={p} />
                  ))}
                </ul>
                {pagina.total > EN_INICIO && (
                  <div className="mt-8 text-center">
                    <Link to="/productos" className={claseBoton.secundario}>
                      Ver los {pagina.total} productos
                    </Link>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
