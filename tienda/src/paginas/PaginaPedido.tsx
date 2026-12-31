import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import { ApiError, mensajeDeError } from "../api/cliente";
import { crearPedido, useInfoTienda, type FormaPago, type InfoTienda, type NuevoPedido } from "../api/tienda";
import { aceptarPrecios, vaciar } from "../carrito/almacen";
import { borrador, claveDelIntento, olvidarIntento, ultimoPedido, type DatosFormulario } from "../carrito/sesion";
import { useCarrito } from "../carrito/useCarrito";
import { formatearPesos, normalizarCelular } from "../formato";
import { Aviso } from "../ui/Aviso";
import { Boton, claseBoton } from "../ui/Boton";
import { Campo, CampoLargo, Opciones } from "../ui/Campo";
import { claseAncho } from "../ui/Plantilla";
import { CarritoVacio } from "./PaginaCarrito";

const vacio: DatosFormulario = {
  nombre: "",
  celular: "",
  ciudad: "",
  direccion: "",
  complemento: "",
  barrio: "",
  formaPago: "",
  observacion: "",
};

type Errores = Partial<Record<keyof DatosFormulario | "autoriza", string>>;

/** En el orden de la pantalla: el primero con error recibe el foco. */
function validar(d: DatosFormulario, autoriza: boolean): Errores {
  const errores: Errores = {};
  if (!d.nombre.trim()) errores.nombre = "Escribe tu nombre.";
  if (!normalizarCelular(d.celular)) errores.celular = "Escribe un celular de 10 dígitos que empiece por 3.";
  if (!d.ciudad) errores.ciudad = "Elige la ciudad.";
  if (!d.direccion.trim()) errores.direccion = "Escribe la dirección de entrega.";
  if (!d.barrio.trim()) errores.barrio = "Escribe el barrio.";
  if (!d.formaPago) errores.formaPago = "Elige cómo vas a pagar.";
  if (!autoriza) errores.autoriza = "Para hacer el pedido debes autorizar el uso de tus datos.";
  return errores;
}

export function PaginaPedido() {
  const info = useInfoTienda();
  const carrito = useCarrito();
  const navegar = useNavigate();
  const [datos, setDatos] = useState<DatosFormulario>(() => ({ ...vacio, ...borrador.leer() }));
  const [autoriza, setAutoriza] = useState(false);
  const [errores, setErrores] = useState<Errores>({});
  const terminado = useRef(false);

  useEffect(() => borrador.guardar(datos), [datos]);

  const enviar = useMutation({
    mutationFn: (pedido: NuevoPedido) => crearPedido({ ...pedido, claveUnica: claveDelIntento(pedido) }),
    onSuccess: (creado, pedido) => {
      ultimoPedido.guardar({
        ...creado,
        nombre: pedido.nombre,
        ciudad: pedido.ciudad,
        direccion: pedido.direccion,
        complemento: pedido.complemento,
        barrio: pedido.barrio,
        formaPago: pedido.formaPago,
        lineas: carrito.lineas.map((l) => ({ nombre: l.nombre, cantidad: l.cantidad, total: l.precio * l.cantidad })),
      });
      terminado.current = true;
      olvidarIntento();
      vaciar();
      void navegar("/pedido/recibido", { replace: true });
    },
    onError: (error) => {
      // Cambió un precio, el stock o el producto: se muestra lo de ahora para que decida
      if (error instanceof ApiError && error.estado === 409) void carrito.recargar();
    },
  });

  if (carrito.lineas.length === 0) return terminado.current ? null : <CarritoVacio />;

  const cambiar = <C extends keyof DatosFormulario>(campo: C, valor: DatosFormulario[C]) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    if (errores[campo]) setErrores((e) => ({ ...e, [campo]: undefined }));
  };
  const texto = (campo: Exclude<keyof DatosFormulario, "ciudad" | "formaPago">) => ({
    id: campo,
    value: datos[campo],
    onChange: (e: { target: { value: string } }) => cambiar(campo, e.target.value),
    error: errores[campo],
  });

  function alEnviar(e: FormEvent) {
    e.preventDefault();
    const nuevos = validar(datos, autoriza);
    setErrores(nuevos);
    const primero = Object.keys(nuevos)[0];
    if (primero) {
      document.getElementById(primero)?.focus();
      return;
    }
    if (!carrito.listo || carrito.cargando || enviar.isPending) return;

    // Al enviar, el total que está en pantalla es el que acepta
    aceptarPrecios(new Map(carrito.lineas.map((l) => [l.varianteId, l.precio])));
    enviar.mutate({
      nombre: datos.nombre.trim(),
      celular: normalizarCelular(datos.celular)!,
      ciudad: datos.ciudad,
      direccion: datos.direccion.trim(),
      complemento: datos.complemento.trim() || null,
      barrio: datos.barrio.trim(),
      formaPago: datos.formaPago as FormaPago,
      observacion: datos.observacion.trim() || null,
      autorizaDatos: autoriza,
      subtotalEsperado: carrito.subtotal,
      lineas: carrito.lineas.map((l) => ({ varianteId: l.varianteId, cantidad: l.cantidad })),
    });
  }

  return (
    <div className={`${claseAncho} pt-8`}>
      <title>Datos de entrega | Minino's Pet Shop</title>
      <h1 className="text-2xl font-extrabold text-bosque-900 sm:text-3xl">Datos de entrega</h1>

      {!info.data ? (
        <div className="mt-6">
          {info.error ? <Aviso>{mensajeDeError(info.error)}</Aviso> : <div className="h-96 animate-pulse rounded-3xl bg-stone-200/60" />}
        </div>
      ) : (
        <form noValidate onSubmit={alEnviar} className="mt-6 grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
          <div className="space-y-5 rounded-3xl bg-white p-5 ring-1 ring-stone-200/80 sm:p-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo etiqueta="Nombre completo" {...texto("nombre")} autoComplete="name" maxLength={150} />
              <Campo etiqueta="Celular con WhatsApp" {...texto("celular")} type="tel" autoComplete="tel" maxLength={20} />
            </div>
            <Opciones
              nombre="ciudad"
              titulo="Ciudad"
              opciones={info.data.ciudades.map((c) => ({ valor: c, texto: c }))}
              valor={datos.ciudad}
              alCambiar={(v) => cambiar("ciudad", v)}
              error={errores.ciudad}
            />
            <Campo
              etiqueta="Dirección"
              {...texto("direccion")}
              autoComplete="address-line1"
              maxLength={200}
              placeholder="Calle 10 # 20-30"
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo etiqueta="Barrio" {...texto("barrio")} maxLength={100} />
              <Campo
                etiqueta="Torre, apto, conjunto"
                opcional
                {...texto("complemento")}
                autoComplete="address-line2"
                maxLength={200}
              />
            </div>
            <Opciones
              nombre="formaPago"
              titulo="¿Cómo vas a pagar?"
              opciones={info.data.formasDePago.map((f) => ({ valor: f, texto: f }))}
              valor={datos.formaPago}
              alCambiar={(v) => cambiar("formaPago", v)}
              error={errores.formaPago}
            />
            <CampoLargo
              etiqueta="Algo que debamos saber"
              opcional
              {...texto("observacion")}
              maxLength={500}
              placeholder="Ej. el timbre no funciona, llamar al llegar"
            />
            <div>
              <label className="flex items-start gap-3 text-stone-700">
                <input
                  id="autoriza"
                  type="checkbox"
                  checked={autoriza}
                  onChange={(e) => {
                    setAutoriza(e.target.checked);
                    setErrores((x) => ({ ...x, autoriza: undefined }));
                  }}
                  aria-invalid={!!errores.autoriza}
                  aria-describedby={errores.autoriza ? "autoriza-error" : undefined}
                  className="mt-1 size-5 shrink-0 accent-bosque-700"
                />
                <span>
                  Autorizo a {info.data.nombre} a usar mis datos para gestionar y entregar mi pedido, según su{" "}
                  <Link to="/datos-personales" target="_blank" className="font-bold text-bosque-700 underline">
                    política de datos personales
                  </Link>
                  .
                </span>
              </label>
              {errores.autoriza && (
                <p id="autoriza-error" className="mt-1.5 text-sm font-bold text-red-700">
                  {errores.autoriza}
                </p>
              )}
            </div>
          </div>

          <Resumen info={info.data} carrito={carrito} enviando={enviar.isPending} error={enviar.error} />
        </form>
      )}
    </div>
  );
}

function Resumen({
  info,
  carrito,
  enviando,
  error,
}: {
  info: InfoTienda;
  carrito: ReturnType<typeof useCarrito>;
  enviando: boolean;
  error: unknown;
}) {
  const gratis = info.domicilioGratisSobre !== null && carrito.subtotal > info.domicilioGratisSobre;
  const conProblemas = carrito.lineas.some((l) => l.estado !== "disponible");

  return (
    <aside className="space-y-4 rounded-3xl bg-white p-5 ring-1 ring-stone-200/80 lg:sticky lg:top-28" aria-label="Resumen del pedido">
      <h2 className="text-lg font-extrabold text-stone-900">Tu pedido</h2>
      <ul className="space-y-2 text-sm text-stone-700">
        {carrito.lineas.map((l) => (
          <li key={l.varianteId} className="flex justify-between gap-3">
            <span className="min-w-0">
              {l.cantidad} × {l.nombre}
              {l.estado !== "disponible" && (
                <span className="block font-bold text-red-700">{l.estado === "agotado" ? "Se agotó" : "Ya no está en la tienda"}</span>
              )}
              {l.estado === "disponible" && l.precioAnterior !== null && (
                <span className="block font-bold text-ambar-800">
                  Cada uno pasó de {formatearPesos(l.precioAnterior)} a {formatearPesos(l.precio)}
                </span>
              )}
            </span>
            <span className="shrink-0 font-bold tabular-nums">{formatearPesos(l.precio * l.cantidad)}</span>
          </li>
        ))}
      </ul>
      <dl className="space-y-2 border-t border-stone-200 pt-4 text-stone-700">
        <div className="flex justify-between">
          <dt>Productos</dt>
          <dd className="tabular-nums">{formatearPesos(carrito.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Domicilio</dt>
          <dd className={gratis ? "font-extrabold text-bosque-700" : ""}>{gratis ? "Gratis" : "Por confirmar"}</dd>
        </div>
        <div className="flex items-baseline justify-between text-lg font-extrabold text-stone-900">
          <dt>{gratis ? "Total" : "Total sin domicilio"}</dt>
          <dd className="tabular-nums">{formatearPesos(carrito.subtotal)}</dd>
        </div>
      </dl>
      {!gratis && <p className="text-sm text-stone-600">Te confirmamos el valor del domicilio por WhatsApp antes de enviarlo.</p>}
      {error ? <Aviso>{mensajeDeError(error)}</Aviso> : null}
      {!error && carrito.error ? <Aviso>No pudimos verificar los precios. {mensajeDeError(carrito.error)}</Aviso> : null}
      {conProblemas ? (
        <Link to="/carrito" className={`${claseBoton.primario} w-full`}>
          Corregir el carrito
        </Link>
      ) : (
        <Boton type="submit" className="w-full" cargando={enviando || carrito.cargando} disabled={!!carrito.error}>
          Hacer pedido
        </Boton>
      )}
      <Link to="/carrito" className="flex min-h-11 items-center justify-center font-bold text-bosque-700 hover:underline">
        Volver al carrito
      </Link>
    </aside>
  );
}
