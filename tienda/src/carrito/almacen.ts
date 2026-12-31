import { useSyncExternalStore } from "react";
import type { Producto, Variante } from "../api/tienda";

/** Lo que se guarda en el navegador. El precio es el que vio el cliente al agregarlo: sirve para avisar si cambia. */
export interface LineaGuardada {
  productoId: string;
  varianteId: string;
  nombre: string;
  precio: number;
  cantidad: number;
}

const CLAVE = "mininos.carrito";
/** Lo que admite la API en un pedido. */
export const MAXIMO_LINEAS = 40;

let lineas = leer();
const oyentes = new Set<() => void>();

function leer(): LineaGuardada[] {
  try {
    const datos: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
    return Array.isArray(datos) ? datos.filter(esLinea) : [];
  } catch {
    return [];
  }
}

function esLinea(x: unknown): x is LineaGuardada {
  const l = x as LineaGuardada | null;
  return (
    typeof l?.productoId === "string" &&
    typeof l.varianteId === "string" &&
    typeof l.nombre === "string" &&
    typeof l.precio === "number" &&
    Number.isInteger(l.cantidad) &&
    l.cantidad > 0
  );
}

function guardar(nuevas: LineaGuardada[]) {
  lineas = nuevas;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(nuevas));
  } catch {
    // Navegación privada o sin espacio: el carrito dura hasta cerrar la página
  }
  oyentes.forEach((avisar) => avisar());
}

// El carrito cambió en otra pestaña
window.addEventListener("storage", (e) => {
  if (e.key !== CLAVE && e.key !== null) return;
  lineas = leer();
  oyentes.forEach((avisar) => avisar());
});

export const useLineas = () =>
  useSyncExternalStore(
    (avisar) => {
      oyentes.add(avisar);
      return () => oyentes.delete(avisar);
    },
    () => lineas,
  );

export const nombreCompleto = (producto: Producto, variante: Variante) =>
  variante.nombre ? `${producto.nombre} · ${variante.nombre}` : producto.nombre;

/** Devuelve false si el carrito ya no admite más productos distintos. */
export function agregar(producto: Producto, variante: Variante, cantidad: number, maximo: number): boolean {
  const actual = lineas.find((l) => l.varianteId === variante.id);
  if (!actual && lineas.length >= MAXIMO_LINEAS) return false;

  const linea: LineaGuardada = {
    productoId: producto.id,
    varianteId: variante.id,
    nombre: nombreCompleto(producto, variante),
    precio: variante.precio,
    cantidad: Math.min(maximo, (actual?.cantidad ?? 0) + cantidad),
  };
  guardar(actual ? lineas.map((l) => (l === actual ? linea : l)) : [...lineas, linea]);
  return true;
}

export const cambiarCantidad = (varianteId: string, cantidad: number) =>
  guardar(
    cantidad <= 0
      ? lineas.filter((l) => l.varianteId !== varianteId)
      : lineas.map((l) => (l.varianteId === varianteId ? { ...l, cantidad } : l)),
  );

/** El cliente ya vio los precios nuevos. */
export const aceptarPrecios = (precios: Map<string, number>) =>
  guardar(lineas.map((l) => ({ ...l, precio: precios.get(l.varianteId) ?? l.precio })));

export const vaciar = () => guardar([]);
