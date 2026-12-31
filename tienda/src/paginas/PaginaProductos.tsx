import { Link, useSearchParams } from "react-router";
import { mensajeDeError } from "../api/cliente";
import { useCategorias, useProductos } from "../api/tienda";
import { Aviso } from "../ui/Aviso";
import { Boton, claseBoton } from "../ui/Boton";
import { claseAncho } from "../ui/Plantilla";
import { claseCuadricula, CuadriculaCargando, TarjetaProducto } from "../ui/TarjetaProducto";

export function PaginaProductos() {
  const [parametros] = useSearchParams();
  const busqueda = (parametros.get("busqueda") ?? "").trim().slice(0, 100);
  const categoriaId = parametros.get("categoria");
  const categorias = useCategorias().data ?? [];
  const lista = useProductos(busqueda, categoriaId);

  const productos = lista.data?.pages.flatMap((p) => p.items) ?? [];
  const total = lista.data?.pages[0]?.total ?? 0;
  const categoria = categorias.find((c) => c.id === categoriaId);
  const titulo = busqueda ? `Resultados para “${busqueda}”` : (categoria?.nombre ?? "Todos los productos");

  /** Cambiar de categoría conserva lo buscado. */
  const enlace = (id: string | null) => {
    const p = new URLSearchParams();
    if (busqueda) p.set("busqueda", busqueda);
    if (id) p.set("categoria", id);
    return `/productos${p.size > 0 ? `?${p}` : ""}`;
  };

  return (
    <div className={`${claseAncho} pt-8`}>
      <title>{`${titulo} | Minino's Pet Shop`}</title>
      <h1 className="text-2xl font-extrabold text-bosque-900 sm:text-3xl">{titulo}</h1>
      <p className="mt-1 min-h-6 text-stone-600" role="status">
        {lista.data && !lista.isPlaceholderData ? `${total} ${total === 1 ? "producto" : "productos"}` : ""}
      </p>

      {categorias.length > 1 && (
        <nav aria-label="Categorías" className="-mx-4 mt-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          <ul className="flex w-max gap-2 p-0.5 sm:w-auto sm:flex-wrap">
            {[{ id: null, nombre: "Todas" }, ...categorias].map((c) => (
              <li key={c.id ?? "todas"}>
                <Link
                  to={enlace(c.id)}
                  aria-current={categoriaId === c.id ? "true" : undefined}
                  className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-bold whitespace-nowrap text-bosque-800 ring-1 ring-stone-200 hover:bg-bosque-50 aria-current:bg-bosque-700 aria-current:text-white aria-current:ring-bosque-700"
                >
                  {c.nombre}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className={`mt-6 ${lista.isPlaceholderData ? "opacity-60" : ""}`}>
        {lista.error && productos.length === 0 ? (
          <Aviso>{mensajeDeError(lista.error)}</Aviso>
        ) : lista.isPending ? (
          <CuadriculaCargando />
        ) : productos.length === 0 ? (
          <div className="rounded-2xl bg-white px-6 py-12 text-center ring-1 ring-stone-200/80">
            <p className="text-lg font-bold text-stone-800">No encontramos productos.</p>
            <p className="mt-1 text-stone-600">Prueba con otra palabra o mira todo lo que tenemos.</p>
            <Link to="/productos" className={`${claseBoton.secundario} mt-5`}>
              Ver todos los productos
            </Link>
          </div>
        ) : (
          <>
            <ul className={claseCuadricula}>
              {productos.map((p) => (
                <TarjetaProducto key={p.id} producto={p} />
              ))}
            </ul>
            {lista.hasNextPage && (
              <div className="mt-8 text-center">
                <Boton variante="secundario" cargando={lista.isFetchingNextPage} onClick={() => void lista.fetchNextPage()}>
                  Ver más productos
                </Boton>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
