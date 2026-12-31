import { useState } from "react";
import { PawPrint } from "lucide-react";
import { urlDeImagen } from "../api/cliente";

/** Foto cuadrada del producto. Sin foto (o si no carga) muestra una huella: muchos productos aún no la tienen. */
export function Foto({ url, nombre, className = "", prioridad }: { url: string | null; nombre: string; className?: string; prioridad?: boolean }) {
  const [fallida, setFallida] = useState<string | null>(null);

  return (
    <div className={`flex aspect-square items-center justify-center overflow-hidden bg-white ${className}`}>
      {url && fallida !== url ? (
        <img
          src={urlDeImagen(url)}
          alt={nombre}
          loading={prioridad ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFallida(url)}
          className="size-full object-contain"
        />
      ) : (
        <div className="flex size-full items-center justify-center bg-crema-200/60 text-ambar-200" aria-hidden>
          <PawPrint className="size-1/3" strokeWidth={1.75} />
        </div>
      )}
    </div>
  );
}
