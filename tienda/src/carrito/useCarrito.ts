import { useQueries } from "@tanstack/react-query";
import { ApiError } from "../api/cliente";
import { opcionesProducto } from "../api/tienda";
import { nombreCompleto, useLineas } from "./almacen";

export interface LineaCarrito {
  productoId: string;
  varianteId: string;
  nombre: string;
  imagenUrl: string | null;
  cantidad: number;
  /** El de hoy en el sistema, no el guardado. */
  precio: number;
  /** El que vio al agregarlo, si es distinto al de hoy. */
  precioAnterior: number | null;
  /** retirado = ya no está en la tienda. */
  estado: "disponible" | "agotado" | "retirado";
}

/** El carrito con los precios y la disponibilidad de este momento. */
export function useCarrito() {
  const guardadas = useLineas();
  const ids = [...new Set(guardadas.map((l) => l.productoId))];
  const consultas = useQueries({ queries: ids.map(opcionesProducto) });

  const lineas = guardadas.map((l): LineaCarrito => {
    const consulta = consultas[ids.indexOf(l.productoId)];
    const producto = consulta.data;
    const variante = producto?.variantes.find((v) => v.id === l.varianteId);
    const retirado = (consulta.error instanceof ApiError && consulta.error.estado === 404) || (!!producto && !variante);
    const precio = variante?.precio ?? l.precio;

    return {
      productoId: l.productoId,
      varianteId: l.varianteId,
      nombre: producto && variante ? nombreCompleto(producto, variante) : l.nombre,
      imagenUrl: producto?.imagenUrl ?? null,
      cantidad: l.cantidad,
      precio,
      precioAnterior: precio !== l.precio ? l.precio : null,
      estado: retirado ? "retirado" : variante && !variante.disponible ? "agotado" : "disponible",
    };
  });

  const vigentes = lineas.filter((l) => l.estado !== "retirado");
  return {
    lineas,
    unidades: guardadas.reduce((suma, l) => suma + l.cantidad, 0),
    subtotal: vigentes.reduce((suma, l) => suma + l.precio * l.cantidad, 0),
    cargando: consultas.some((c) => c.isPending),
    /** No se pudo consultar algún precio (un producto retirado no es un fallo). */
    error: consultas.find((c) => c.error && !(c.error instanceof ApiError && c.error.estado === 404))?.error ?? null,
    listo: lineas.length > 0 && lineas.every((l) => l.estado === "disponible"),
    recargar: () => Promise.all(consultas.map((c) => c.refetch())),
  };
}
