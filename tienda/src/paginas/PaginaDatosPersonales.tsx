import type { ReactNode } from "react";
import { useInfoTienda } from "../api/tienda";
import { enumerar, formatearCelular } from "../formato";
import { negocio } from "../negocio";
import { Aviso } from "../ui/Aviso";
import { claseAncho } from "../ui/Plantilla";

/** Política exigida por la Ley 1581 de 2012 y el Decreto 1074 de 2015 (que recoge el 1377 de 2013). */
export function PaginaDatosPersonales() {
  const info = useInfoTienda().data;
  const nombre = info?.nombre ?? "Minino's Pet Shop";
  const { responsable } = negocio;
  const canales = [
    info?.whatsapp ? `el WhatsApp ${formatearCelular(info.whatsapp)}` : null,
    responsable.correo ? `el correo ${responsable.correo}` : null,
  ].filter((c) => c !== null);
  const incompleta = !responsable.nombre || !responsable.direccion || !responsable.correo || !info?.whatsapp;

  return (
    <article className={`${claseAncho} max-w-3xl pt-8`}>
      <title>Tratamiento de datos personales | Minino's Pet Shop</title>
      <h1 className="text-2xl font-extrabold text-bosque-900 sm:text-3xl">Política de tratamiento de datos personales</h1>
      <p className="mt-2 text-stone-600">Vigente desde el {negocio.politicaVigenteDesde}.</p>
      {info && incompleta && (
        <div className="mt-4">
          <Aviso tipo="info">Borrador: faltan datos del responsable. Se deben completar antes de publicar la tienda.</Aviso>
        </div>
      )}

      <div className="mt-8 space-y-8 leading-relaxed text-stone-700">
        <Seccion titulo="1. Quién responde por tus datos">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Responsable: {responsable.nombre ?? "[nombre completo o razón social, con cédula o NIT]"}, propietario del
              establecimiento {nombre}.
            </li>
            <li>Dirección: {responsable.direccion ?? "[dirección y ciudad]"}</li>
            <li>Correo: {responsable.correo ?? "[correo electrónico]"}</li>
            <li>Teléfono: {info?.whatsapp ? formatearCelular(info.whatsapp) : "[teléfono]"}</li>
          </ul>
        </Seccion>

        <Seccion titulo="2. Qué datos pedimos">
          <p>
            Al hacer un pedido te pedimos nombre, celular, ciudad, dirección, barrio, forma de pago y, si quieres, indicaciones
            para la entrega. También guardamos qué compraste y cuándo. Si te registramos como cliente en la tienda, podemos
            guardar tu documento y tu correo, solo si nos los das.
          </p>
          <p>
            No pedimos datos sensibles ni números de tarjetas. La tienda es para mayores de edad: si eres menor, pide a tu
            representante que haga el pedido.
          </p>
        </Seccion>

        <Seccion titulo="3. Para qué los usamos">
          <ul className="list-disc space-y-1 pl-5">
            <li>Registrar, confirmar, cobrar y entregar tu pedido.</li>
            <li>Escribirte por WhatsApp o llamarte sobre ese pedido.</li>
            <li>Atender cambios, garantías, preguntas y reclamos.</li>
            <li>Llevar tu historial de compras, puntos y créditos, si eres cliente registrado.</li>
            <li>Cumplir obligaciones contables, tributarias y legales.</li>
          </ul>
          <p>No los usamos para enviarte publicidad. Si algún día queremos hacerlo, te pediremos permiso aparte.</p>
        </Seccion>

        <Seccion titulo="4. Con quién los compartimos">
          <p>
            No vendemos tus datos. Los conoce quien atiende y entrega tu pedido. Se guardan en servicios de alojamiento
            contratados por nosotros, con servidores que pueden estar fuera de Colombia (por ejemplo, en Estados Unidos), que solo
            pueden usarlos para prestarnos ese servicio. También los entregamos cuando una autoridad lo pide conforme a la ley. Al
            escribirnos por WhatsApp se aplica además la política de esa empresa.
          </p>
        </Seccion>

        <Seccion titulo="5. Tus derechos">
          <ul className="list-disc space-y-1 pl-5">
            <li>Conocer, actualizar y corregir tus datos.</li>
            <li>Pedir prueba de la autorización que nos diste.</li>
            <li>Saber qué uso les hemos dado.</li>
            <li>Consultarlos gratis.</li>
            <li>
              Retirar tu autorización o pedir que los eliminemos, salvo que debamos conservarlos por una obligación legal o
              contractual.
            </li>
            <li>
              Presentar quejas ante la Superintendencia de Industria y Comercio, después de haber hecho el trámite con nosotros.
            </li>
          </ul>
        </Seccion>

        <Seccion titulo="6. Cómo ejercerlos">
          <p>
            Escríbenos {canales.length > 0 ? `por ${enumerar(canales)}` : "por nuestros canales de contacto"}. Dinos tu nombre, el
            celular con el que hiciste el pedido y qué necesitas. El propietario del establecimiento atiende estas solicitudes.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Consultas:</strong> respondemos en máximo 10 días hábiles. Si no alcanzamos, te decimos por qué y respondemos
              en máximo 5 días hábiles más.
            </li>
            <li>
              <strong>Reclamos</strong> (corregir, actualizar o eliminar): respondemos en máximo 15 días hábiles. Si no alcanzamos,
              te decimos por qué y respondemos en máximo 8 días hábiles más. Si falta información, te la pedimos en los 5 días
              siguientes.
            </li>
          </ul>
        </Seccion>

        <Seccion titulo="7. Seguridad y tiempo">
          <p>
            Protegemos tus datos con conexión cifrada y acceso solo para personal autorizado con usuario y contraseña. Los
            conservamos mientras sean necesarios para lo que dice esta política y durante los plazos que exigen las normas
            contables y tributarias. Después los eliminamos.
          </p>
        </Seccion>

        <Seccion titulo="8. Lo que se guarda en tu navegador">
          <p>
            Tu carrito queda guardado en tu navegador para que no lo pierdas. Los datos del formulario solo se guardan mientras la
            pestaña esté abierta. No usamos cookies de publicidad ni de seguimiento.
          </p>
        </Seccion>

        <Seccion titulo="9. Cambios">
          <p>Si cambiamos esta política, publicaremos aquí la versión nueva con su fecha.</p>
        </Seccion>
      </div>
    </article>
  );
}

const Seccion = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="space-y-3">
    <h2 className="text-lg font-extrabold text-stone-900">{titulo}</h2>
    {children}
  </section>
);
