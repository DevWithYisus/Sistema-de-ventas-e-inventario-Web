import type { EstadoPedido, Pedido } from "../../api/tipos";
import { formatearPesos, primerNombre } from "../../utils/formato";

export const etiquetaEstado: Record<EstadoPedido, string> = {
  Nuevo: "Nuevo",
  Confirmado: "Confirmado",
  EnCamino: "En camino",
  Entregado: "Entregado",
  Cancelado: "Cancelado",
};

export const colorEstado: Record<EstadoPedido, string> = {
  Nuevo: "bg-ambar-100 text-ambar-900",
  Confirmado: "bg-bosque-50 text-bosque-800",
  EnCamino: "bg-sky-100 text-sky-900",
  Entregado: "bg-stone-100 text-stone-600",
  Cancelado: "bg-red-50 text-red-700",
};

/** Mensaje para el cliente según cómo va su pedido. */
export function mensajeWhatsapp(p: Pedido, tienda: string): string {
  const saludo = `Hola, ${primerNombre(p.clienteNombre)}.`;
  const total = formatearPesos(p.subtotal + (p.domicilio ?? 0));
  const domicilio = p.domicilio === 0 ? "domicilio gratis" : `incluye domicilio de ${formatearPesos(p.domicilio ?? 0)}`;

  switch (p.estado) {
    case "Nuevo":
      return p.domicilio === null
        ? `${saludo} Recibimos tu pedido ${p.numero} por ${formatearPesos(p.subtotal)}. ` +
            `Te confirmamos el valor del domicilio a ${p.barrio}, ${p.ciudad}: `
        : `${saludo} Recibimos tu pedido ${p.numero} por ${total} (${domicilio}). ¿Nos confirmas la dirección ${p.direccion}, ${p.barrio}?`;
    case "Confirmado":
      return `${saludo} Tu pedido ${p.numero} está confirmado por ${total} (${domicilio}). Te avisamos cuando vaya en camino. ${tienda}`;
    case "EnCamino":
      return `${saludo} Tu pedido ${p.numero} va en camino a ${p.direccion}. ${p.ventaId ? "Ya está pago." : `Total a pagar: ${total}.`} ${tienda}`;
    case "Entregado":
      return `${saludo} Gracias por tu compra (pedido ${p.numero}). ¡Esperamos que a tu mascota le encante! ${tienda}`;
    case "Cancelado":
      return `${saludo} Tu pedido ${p.numero} fue cancelado. Si tienes alguna duda, escríbenos por aquí. ${tienda}`;
  }
}

export const enlaceWhatsapp = (celular: string, mensaje: string) => `https://wa.me/57${celular}?text=${encodeURIComponent(mensaje)}`;
