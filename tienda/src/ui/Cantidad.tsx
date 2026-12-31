import { Minus, Plus, Trash2 } from "lucide-react";

interface Props {
  valor: number;
  maximo: number;
  alCambiar: (valor: number) => void;
  /** Se lee en voz alta: "Quitar uno de Croquetas". */
  de: string;
  /** Con 1 unidad, el botón de restar quita el producto. */
  permiteQuitar?: boolean;
}

export function Cantidad({ valor, maximo, alCambiar, de, permiteQuitar }: Props) {
  const quita = permiteQuitar && valor === 1;
  const clase =
    "flex size-11 items-center justify-center rounded-full text-bosque-800 hover:bg-bosque-50 disabled:text-stone-300 disabled:hover:bg-transparent";

  return (
    <div className="inline-flex items-center rounded-full bg-white ring-1 ring-stone-300">
      <button
        type="button"
        className={clase}
        disabled={valor <= 1 && !permiteQuitar}
        onClick={() => alCambiar(valor - 1)}
        aria-label={quita ? `Quitar ${de} del carrito` : `Quitar uno de ${de}`}
      >
        {quita ? <Trash2 className="size-4" aria-hidden /> : <Minus className="size-4" aria-hidden />}
      </button>
      <span className="w-8 text-center font-extrabold tabular-nums" aria-live="polite">
        {valor}
      </span>
      <button
        type="button"
        className={clase}
        disabled={valor >= maximo}
        onClick={() => alCambiar(valor + 1)}
        aria-label={`Agregar uno de ${de}`}
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}
