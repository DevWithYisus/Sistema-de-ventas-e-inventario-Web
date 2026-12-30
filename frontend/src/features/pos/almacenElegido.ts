import { useState } from "react";
import type { AlmacenDto } from "../../api/tipos";

/** Almacén de donde sale la mercancía: el principal, o el último elegido en este equipo. */
export function useAlmacenElegido(almacenes: AlmacenDto[] | undefined): [string | null, (id: string) => void] {
  const [elegido, setElegido] = useState<string | null>(() => {
    try {
      return localStorage.getItem("mininos.almacen");
    } catch {
      return null;
    }
  });

  const activos = almacenes?.filter((a) => a.activo) ?? [];
  const valido = activos.find((a) => a.id === elegido) ?? activos.find((a) => a.esPrincipal) ?? activos[0];

  function elegir(id: string) {
    setElegido(id);
    try {
      localStorage.setItem("mininos.almacen", id);
    } catch {
      // sin almacenamiento: se recuerda solo mientras la página esté abierta
    }
  }

  return [valido?.id ?? null, elegir];
}
