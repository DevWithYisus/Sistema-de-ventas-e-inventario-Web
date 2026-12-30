import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { solicitar } from "../../api/cliente";
import type { EstadoPedido, Pagina, PagoVentaRequest, Pedido, PedidoResumen, VentaRegistrada } from "../../api/tipos";

export const TAMANO_PEDIDOS = 20;

/** "pendientes" = sin entregar ni cancelar. */
export type VistaPedidos = "pendientes" | "todos" | EstadoPedido;

export interface FiltrosPedidos {
  vista: VistaPedidos;
  busqueda: string;
  pagina: number;
}

export function usePedidos(f: FiltrosPedidos) {
  return useQuery({
    queryKey: ["pedidos", "lista", f],
    queryFn: ({ signal }) => {
      const p = new URLSearchParams({ pagina: String(f.pagina), tamanoPagina: String(TAMANO_PEDIDOS) });
      if (f.vista === "pendientes") p.set("pendientes", "true");
      else if (f.vista !== "todos") p.set("estado", f.vista);
      if (f.busqueda.trim()) p.set("busqueda", f.busqueda.trim());
      return solicitar<Pagina<PedidoResumen>>(`/api/pedidos?${p}`, { senal: signal });
    },
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
}

/** Aviso del menú: cuántos pedidos nuevos hay. */
export function usePedidosNuevos(habilitado: boolean) {
  return useQuery({
    queryKey: ["pedidos", "nuevos"],
    queryFn: ({ signal }) => solicitar<number>("/api/pedidos/nuevos", { senal: signal }),
    enabled: habilitado,
    refetchInterval: 30_000,
  });
}

export function usePedido(id: string | null) {
  return useQuery({
    queryKey: ["pedidos", "detalle", id],
    queryFn: ({ signal }) => solicitar<Pedido>(`/api/pedidos/${id}`, { senal: signal }),
    enabled: !!id,
  });
}

type CambioPedido =
  | { tipo: "estado"; estado: EstadoPedido; motivo?: string; guardarCliente?: boolean }
  | { tipo: "cliente"; clienteId: string | null }
  | { tipo: "celular" }
  | { tipo: "domicilio"; valor: number }
  | { tipo: "cantidad"; detalleId: string; cantidad: number };

export function useCambiarPedido() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, cambio }: { id: string; cambio: CambioPedido }) => {
      const base = `/api/pedidos/${id}`;
      switch (cambio.tipo) {
        case "estado":
          return solicitar<string>(`${base}/estado`, {
            metodo: "PUT",
            cuerpo: { estado: cambio.estado, motivo: cambio.motivo, guardarCliente: cambio.guardarCliente ?? false },
          });
        case "cliente":
          return solicitar<string>(`${base}/cliente`, { metodo: "PUT", cuerpo: { clienteId: cambio.clienteId } });
        case "celular":
          return solicitar<string>(`${base}/cliente/celular`, { metodo: "PUT" });
        case "domicilio":
          return solicitar<string>(`${base}/domicilio`, { metodo: "PUT", cuerpo: { valor: cambio.valor } });
        case "cantidad":
          return solicitar<string>(`${base}/lineas/${cambio.detalleId}`, { metodo: "PUT", cuerpo: { cantidad: cambio.cantidad } });
      }
    },
    // También si falla: normalmente es porque otra persona lo cambió
    onSettled: (_datos, _error, { cambio }) => {
      if (cambio.tipo === "celular" || (cambio.tipo === "estado" && cambio.guardarCliente)) void queryClient.invalidateQueries({ queryKey: ["clientes"] });
      return queryClient.invalidateQueries({ queryKey: ["pedidos"] });
    },
  });
}

export function useCobrarPedido() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, almacenId, pagos }: { id: string; almacenId: string; pagos: PagoVentaRequest[] }) =>
      solicitar<VentaRegistrada>(`/api/pedidos/${id}/cobrar`, { metodo: "POST", cuerpo: { almacenId, pagos } }),
    onSuccess: () => {
      // Crea una venta: cambia la caja, el stock y el dashboard
      for (const clave of ["pedidos", "ventas", "caja", "dashboard", "inventario", "clientes"]) {
        void queryClient.invalidateQueries({ queryKey: [clave] });
      }
    },
  });
}
