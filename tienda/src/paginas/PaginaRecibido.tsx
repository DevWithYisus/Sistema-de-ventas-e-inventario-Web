import { useState } from "react";
import { CircleCheck, MessageCircle } from "lucide-react";
import { Link, Navigate } from "react-router";
import { useInfoTienda } from "../api/tienda";
import { ultimoPedido, type PedidoRecibido } from "../carrito/sesion";
import { enlaceWhatsapp, formatearPesos } from "../formato";
import { negocio } from "../negocio";
import { claseBoton } from "../ui/Boton";
import { claseAncho } from "../ui/Plantilla";

export function PaginaRecibido() {
  const [pedido] = useState(() => ultimoPedido.leer());
  const info = useInfoTienda().data;
  if (!pedido) return <Navigate to="/" replace />;

  return (
    <div className={`${claseAncho} max-w-2xl pt-10`}>
      <title>¡Pedido recibido! | Minino's Pet Shop</title>
      <div className="rounded-3xl bg-white p-6 ring-1 ring-stone-200/80 sm:p-8">
        <CircleCheck className="size-12 text-bosque-600" aria-hidden />
        <h1 className="mt-3 text-3xl font-extrabold text-bosque-900">¡Pedido recibido!</h1>
        <p className="mt-2 text-lg text-stone-700">
          Tu número de pedido es <strong className="whitespace-nowrap text-stone-900">{pedido.numero}</strong>.
        </p>
        <p className="mt-2 text-stone-700">
          {pedido.domicilio === null
            ? "Te escribiremos por WhatsApp para confirmar el valor del domicilio y la entrega."
            : "Te escribiremos por WhatsApp para confirmar la entrega."}{" "}
          Atendemos de {negocio.horario}
        </p>

        {info?.whatsapp && (
          <div className="mt-6 rounded-2xl bg-bosque-50 p-4">
            <p className="font-bold text-bosque-900">¿Quieres que lo confirmemos más rápido? Escríbenos tú.</p>
            <a
              href={enlaceWhatsapp(info.whatsapp, mensaje(pedido))}
              target="_blank"
              rel="noreferrer"
              className={`${claseBoton.primario} mt-3 w-full sm:w-auto`}
            >
              <MessageCircle className="size-5" aria-hidden /> Enviar por WhatsApp
            </a>
          </div>
        )}

        <h2 className="mt-8 text-lg font-extrabold text-stone-900">Resumen</h2>
        <ul className="mt-3 space-y-2 text-stone-700">
          {pedido.lineas.map((l, i) => (
            <li key={i} className="flex justify-between gap-4">
              <span>
                {l.cantidad} × {l.nombre}
              </span>
              <span className="shrink-0 font-bold tabular-nums">{formatearPesos(l.total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-stone-200 pt-4 text-stone-700">
          <div className="flex justify-between">
            <dt>Domicilio</dt>
            <dd className="font-bold">{textoDomicilio(pedido)}</dd>
          </div>
          <div className="flex justify-between text-lg font-extrabold text-stone-900">
            <dt>{pedido.domicilio === null ? "Total sin domicilio" : "Total"}</dt>
            <dd className="tabular-nums">{formatearPesos(pedido.total)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-stone-700">
          Se entrega en {direccion(pedido)}. Pagas {pedido.formaPago === "Efectivo" ? "en efectivo" : "por transferencia"}.
        </p>
      </div>
      <div className="mt-6 text-center">
        <Link to="/productos" className={claseBoton.secundario}>
          Volver a la tienda
        </Link>
      </div>
    </div>
  );
}

const textoDomicilio = (p: PedidoRecibido) =>
  p.domicilio === null ? "Por confirmar" : p.domicilio === 0 ? "Gratis" : formatearPesos(p.domicilio);

const direccion = (p: PedidoRecibido) => [p.direccion, p.complemento, p.barrio, p.ciudad].filter(Boolean).join(", ");

const mensaje = (p: PedidoRecibido) =>
  [
    `Hola, soy ${p.nombre}. Hice el pedido ${p.numero} en la página:`,
    ...p.lineas.map((l) => `- ${l.cantidad} x ${l.nombre}`),
    `${p.domicilio === null ? "Total sin domicilio" : "Total"}: ${formatearPesos(p.total)}`,
    `Entrega: ${direccion(p)}`,
    `Pago: ${p.formaPago}`,
    ...(p.domicilio === null ? ["¿Me confirman el valor del domicilio?"] : []),
  ].join("\n");
