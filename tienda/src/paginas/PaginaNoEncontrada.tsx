import { Link } from "react-router";
import { claseBoton } from "../ui/Boton";
import { claseAncho } from "../ui/Plantilla";

export function PaginaNoEncontrada({ titulo = "Esta página no existe" }: { titulo?: string }) {
  return (
    <div className={`${claseAncho} py-20 text-center`}>
      <title>{`${titulo} | Minino's Pet Shop`}</title>
      <h1 className="text-2xl font-extrabold text-bosque-900 sm:text-3xl">{titulo}</h1>
      <p className="mt-2 text-stone-600">Mira lo que tenemos disponible hoy.</p>
      <Link to="/productos" className={`${claseBoton.primario} mt-6`}>
        Ver productos
      </Link>
    </div>
  );
}
