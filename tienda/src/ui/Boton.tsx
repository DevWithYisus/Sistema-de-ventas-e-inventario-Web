import type { ButtonHTMLAttributes } from "react";
import { LoaderCircle } from "lucide-react";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bosque-600 disabled:cursor-not-allowed";

/** También para enlaces que se ven como botón. */
export const claseBoton = {
  primario: `${base} bg-bosque-700 text-white hover:bg-bosque-800 disabled:bg-stone-300 disabled:text-stone-600`,
  secundario: `${base} bg-white text-bosque-800 ring-1 ring-bosque-200 hover:bg-bosque-50 disabled:text-stone-400`,
  ambar: `${base} bg-ambar-400 text-bosque-950 hover:bg-ambar-300`,
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: keyof typeof claseBoton;
  cargando?: boolean;
}

export function Boton({ variante = "primario", cargando, className = "", disabled, children, type = "button", ...resto }: Props) {
  return (
    <button {...resto} type={type} disabled={disabled || cargando} className={`${claseBoton[variante]} ${className}`}>
      {cargando && <LoaderCircle className="size-5 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
