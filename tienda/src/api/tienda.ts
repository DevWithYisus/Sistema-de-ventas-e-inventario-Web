import { keepPreviousData, queryOptions, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { solicitar } from "./cliente";

export type FormaPago = "Efectivo" | "Transferencia";

export interface InfoTienda {
  nombre: string;
  whatsapp: string | null;
  /** El domicilio es gratis si el pedido vale MÁS que esto; null = nunca. */
  domicilioGratisSobre: number | null;
  ciudades: string[];
  formasDePago: FormaPago[];
  cantidadMaxima: number;
}

export interface Variante {
  id: string;
  /** null si el producto no tiene presentaciones. */
  nombre: string | null;
  precio: number;
  disponible: boolean;
}

export interface Producto {
  id: string;
  nombre: string;
  descripcion: string | null;
  imagenUrl: string | null;
  categoriaId: string | null;
  categoria: string | null;
  /** El menor de sus variantes. */
  precio: number;
  disponible: boolean;
  variantes: Variante[];
}

export interface Categoria {
  id: string;
  nombre: string;
  productos: number;
}

interface Pagina<T> {
  items: T[];
  pagina: number;
  tamanoPagina: number;
  total: number;
}

export interface NuevoPedido {
  nombre: string;
  celular: string;
  ciudad: string;
  direccion: string;
  complemento: string | null;
  barrio: string;
  formaPago: FormaPago;
  observacion: string | null;
  autorizaDatos: boolean;
  /** Lo que vio el cliente: si un precio cambió, la API lo rechaza para que lo revise. */
  subtotalEsperado: number;
  lineas: { varianteId: string; cantidad: number }[];
}

export interface PedidoCreado {
  numero: string;
  subtotal: number;
  /** null = por confirmar; 0 = gratis. */
  domicilio: number | null;
  total: number;
}

export const useInfoTienda = () =>
  useQuery({
    queryKey: ["info"],
    queryFn: ({ signal }) => solicitar<InfoTienda>("/", { senal: signal }),
    staleTime: 5 * 60_000,
  });

export const useCategorias = () =>
  useQuery({
    queryKey: ["categorias"],
    queryFn: ({ signal }) => solicitar<Categoria[]>("/categorias", { senal: signal }),
    staleTime: 5 * 60_000,
  });

export const useProductos = (busqueda: string, categoriaId: string | null) =>
  useInfiniteQuery({
    queryKey: ["productos", busqueda, categoriaId],
    queryFn: ({ pageParam, signal }) => {
      const p = new URLSearchParams({ pagina: String(pageParam), tamanoPagina: "24" });
      if (busqueda) p.set("busqueda", busqueda);
      if (categoriaId) p.set("categoriaId", categoriaId);
      return solicitar<Pagina<Producto>>(`/productos?${p}`, { senal: signal });
    },
    initialPageParam: 1,
    getNextPageParam: (u) => (u.pagina * u.tamanoPagina < u.total ? u.pagina + 1 : undefined),
    placeholderData: keepPreviousData,
  });

export const opcionesProducto = (id: string) =>
  queryOptions({
    queryKey: ["producto", id],
    queryFn: ({ signal }) => solicitar<Producto>(`/productos/${encodeURIComponent(id)}`, { senal: signal }),
  });

export const crearPedido = (pedido: NuevoPedido & { claveUnica: string }) =>
  solicitar<PedidoCreado>("/pedidos", { cuerpo: pedido });
