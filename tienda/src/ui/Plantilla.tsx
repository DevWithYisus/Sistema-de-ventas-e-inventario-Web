import { useEffect, useState, type FormEvent } from "react";
import { Clock, MapPin, MessageCircle, Search, ShoppingBag } from "lucide-react";
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from "react-router";
import { useInfoTienda } from "../api/tienda";
import { useLineas } from "../carrito/almacen";
import { enlaceWhatsapp, enumerar, formatearCelular, formatearPesos } from "../formato";
import { negocio } from "../negocio";

export const claseAncho = "mx-auto w-full max-w-6xl px-4 sm:px-6";

export function Plantilla() {
  const info = useInfoTienda().data;
  const unidades = useLineas().reduce((suma, l) => suma + l.cantidad, 0);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-bold focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Saltar al contenido
      </a>

      {info && info.domicilioGratisSobre !== null && (
        <p className="bg-ambar-400 px-4 py-2 text-center text-sm font-bold text-bosque-950">
          Domicilio gratis en compras de más de {formatearPesos(info.domicilioGratisSobre)}
        </p>
      )}

      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-crema-50">
        <div className={`${claseAncho} flex flex-wrap items-center gap-x-4 gap-y-2 py-2 sm:flex-nowrap`}>
          <Link to="/" className="shrink-0" aria-label="Minino's Pet Shop, inicio">
            <img src="/logo.webp" alt="" width={64} height={64} className="size-14 sm:size-16" />
          </Link>
          <Buscador />
          <Link
            to="/carrito"
            className="ml-auto inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 font-extrabold text-bosque-900 ring-1 ring-bosque-200 hover:bg-bosque-50"
          >
            <ShoppingBag className="size-5" aria-hidden />
            Carrito
            {unidades > 0 && (
              <span className="min-w-6 rounded-full bg-bosque-700 px-1.5 py-0.5 text-center text-xs text-white tabular-nums">
                {unidades}
                <span className="sr-only"> productos</span>
              </span>
            )}
          </Link>
        </div>
      </header>

      <main id="contenido" className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-16 bg-bosque-900 text-crema-100">
        <div className={`${claseAncho} grid gap-8 py-10 sm:grid-cols-[auto_1fr_auto] sm:items-center`}>
          <img src="/logo.webp" alt="" width={96} height={96} loading="lazy" className="size-24" />
          <ul className="space-y-2 text-sm">
            {info && (
              <li className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0 text-ambar-300" aria-hidden /> Domicilios en {enumerar(info.ciudades)}
              </li>
            )}
            <li className="flex items-center gap-2">
              <Clock className="size-4 shrink-0 text-ambar-300" aria-hidden /> Atendemos de {negocio.horario}
            </li>
            {info?.whatsapp && (
              <li className="flex items-center gap-2">
                <MessageCircle className="size-4 shrink-0 text-ambar-300" aria-hidden />
                <a
                  href={enlaceWhatsapp(info.whatsapp, "Hola, tengo una pregunta sobre la tienda.")}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold underline-offset-4 hover:underline"
                >
                  WhatsApp {formatearCelular(info.whatsapp)}
                </a>
              </li>
            )}
          </ul>
          <Link to="/datos-personales" className="text-sm font-bold underline-offset-4 hover:underline">
            Tratamiento de datos personales
          </Link>
        </div>
      </footer>
    </div>
  );
}

function Buscador() {
  const navegar = useNavigate();
  const { pathname } = useLocation();
  const [parametros] = useSearchParams();
  const actual = pathname === "/productos" ? (parametros.get("busqueda") ?? "") : "";
  const [texto, setTexto] = useState(actual);

  useEffect(() => setTexto(actual), [actual]);

  function buscar(e: FormEvent) {
    e.preventDefault();
    const limpio = texto.trim();
    void navegar(limpio ? `/productos?${new URLSearchParams({ busqueda: limpio })}` : "/productos");
  }

  return (
    <form role="search" onSubmit={buscar} className="relative order-last w-full sm:order-none sm:max-w-xl sm:flex-1">
      <Search className="pointer-events-none absolute inset-y-0 left-4 my-auto size-5 text-stone-500" aria-hidden />
      <input
        type="search"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        maxLength={100}
        enterKeyHint="search"
        placeholder="¿Qué necesita tu mascota?"
        aria-label="Buscar productos"
        className="block min-h-11 w-full rounded-full bg-white pr-4 pl-12 text-base ring-1 ring-stone-300 placeholder:text-stone-500 focus:ring-2 focus:ring-bosque-600 focus:outline-none"
      />
    </form>
  );
}
