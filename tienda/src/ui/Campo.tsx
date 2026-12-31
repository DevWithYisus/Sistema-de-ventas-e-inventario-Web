import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

const clase =
  "block w-full min-h-12 rounded-xl bg-white px-4 text-base text-stone-900 ring-1 ring-stone-300 placeholder:text-stone-500 focus:ring-2 focus:ring-bosque-600 focus:outline-none aria-invalid:ring-2 aria-invalid:ring-red-600";

interface Comun {
  id: string;
  etiqueta: string;
  opcional?: boolean;
  error?: string | null;
}

function Marco({ id, etiqueta, opcional, error, children }: Comun & { children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-bold text-stone-800">
        {etiqueta}
        {opcional && <span className="font-normal text-stone-600"> (opcional)</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-bold text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function Campo({ etiqueta, opcional, error, ...resto }: Comun & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Marco id={resto.id} etiqueta={etiqueta} opcional={opcional} error={error}>
      <input {...resto} aria-invalid={!!error} aria-describedby={error ? `${resto.id}-error` : undefined} className={clase} />
    </Marco>
  );
}

export function CampoLargo({ etiqueta, opcional, error, ...resto }: Comun & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Marco id={resto.id} etiqueta={etiqueta} opcional={opcional} error={error}>
      <textarea {...resto} rows={3} className={`${clase} py-3`} />
    </Marco>
  );
}

/** Pocas opciones a la vista, en vez de una lista desplegable. */
export function Opciones<T extends string>({
  nombre,
  titulo,
  opciones,
  valor,
  alCambiar,
  error,
}: {
  nombre: string;
  titulo: string;
  opciones: readonly { valor: T; texto: string }[];
  valor: T | "";
  alCambiar: (valor: T) => void;
  error?: string | null;
}) {
  return (
    <fieldset aria-describedby={error ? `${nombre}-error` : undefined}>
      <legend className="mb-1.5 font-bold text-stone-800">{titulo}</legend>
      <div className="grid grid-cols-2 gap-2">
        {opciones.map((o, i) => (
          <label
            key={o.valor}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl bg-white px-4 font-bold text-stone-800 ring-1 ring-stone-300 has-checked:bg-bosque-50 has-checked:ring-2 has-checked:ring-bosque-600 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-bosque-600"
          >
            <input
              id={i === 0 ? nombre : undefined}
              type="radio"
              name={nombre}
              checked={valor === o.valor}
              onChange={() => alCambiar(o.valor)}
              className="size-4 accent-bosque-700"
            />
            {o.texto}
          </label>
        ))}
      </div>
      {error && (
        <p id={`${nombre}-error`} className="mt-1.5 text-sm font-bold text-red-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}
