import type { FormaPago, NuevoPedido, PedidoCreado } from "../api/tienda";

// Datos que solo viven mientras la pestaña esté abierta: en un equipo compartido no quedan guardados.

export interface DatosFormulario {
  nombre: string;
  celular: string;
  ciudad: string;
  direccion: string;
  complemento: string;
  barrio: string;
  formaPago: FormaPago | "";
  observacion: string;
}

export interface PedidoRecibido extends PedidoCreado {
  nombre: string;
  ciudad: string;
  direccion: string;
  complemento: string | null;
  barrio: string;
  formaPago: FormaPago;
  lineas: { nombre: string; cantidad: number; total: number }[];
}

function guardado<T>(clave: string) {
  return {
    leer(): T | null {
      try {
        return JSON.parse(sessionStorage.getItem(clave) ?? "null") as T | null;
      } catch {
        return null;
      }
    },
    guardar(valor: T | null) {
      try {
        if (valor === null) sessionStorage.removeItem(clave);
        else sessionStorage.setItem(clave, JSON.stringify(valor));
      } catch {
        // Sin almacenamiento se pierde al recargar, nada más
      }
    },
  };
}

export const borrador = guardado<DatosFormulario>("mininos.formulario");
export const ultimoPedido = guardado<PedidoRecibido>("mininos.ultimoPedido");

const intento = guardado<{ contenido: string; clave: string }>("mininos.intento");

/**
 * La misma clave mientras el pedido no cambie: si se cae el internet después de enviarlo y el cliente reintenta,
 * la API devuelve el pedido ya creado en vez de duplicarlo. Si cambia algo, es otro pedido.
 */
export function claveDelIntento(pedido: NuevoPedido): string {
  const contenido = JSON.stringify(pedido);
  const anterior = intento.leer();
  if (anterior?.contenido === contenido) return anterior.clave;

  const clave = crypto.randomUUID();
  intento.guardar({ contenido, clave });
  return clave;
}

export const olvidarIntento = () => intento.guardar(null);
