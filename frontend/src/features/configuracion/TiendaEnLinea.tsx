import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleCheck } from "lucide-react";
import { mensajeDeError, solicitar } from "../../api/cliente";
import type { ConfiguracionVentas } from "../../api/tipos";
import { Alerta } from "../../ui/Alerta";
import { Boton } from "../../ui/Boton";
import { Dinero, Etiqueta, Texto } from "../../ui/Campos";
import { Tarjeta } from "../../ui/Tarjeta";

export function TiendaEnLinea({ inicial }: { inicial: ConfiguracionVentas }) {
  const queryClient = useQueryClient();
  const [whatsapp, setWhatsapp] = useState(inicial.tiendaWhatsapp ?? "");
  const [gratisSobre, setGratisSobre] = useState(inicial.domicilioGratisSobre);

  const guardar = useMutation({
    mutationFn: () =>
      solicitar<ConfiguracionVentas>("/api/ventas/configuracion/tienda", {
        metodo: "PUT",
        cuerpo: { whatsapp: whatsapp.trim() || null, domicilioGratisSobre: gratisSobre },
      }),
    onSuccess: (nueva) => queryClient.setQueryData(["ventas", "configuracion"], nueva),
  });

  function alEnviar(e: FormEvent) {
    e.preventDefault();
    guardar.mutate();
  }

  return (
    <Tarjeta titulo="Tienda en línea" descripcion="Domicilios en Bogotá y Soacha.">
      <form onSubmit={alEnviar} onChange={() => guardar.isSuccess && guardar.reset()} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Etiqueta htmlFor="tienda-whatsapp" ayuda="(recibe los mensajes)">
              WhatsApp de la tienda
            </Etiqueta>
            <Texto
              id="tienda-whatsapp"
              inputMode="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="300 123 4567"
              maxLength={20}
            />
          </div>
          <div>
            <Etiqueta htmlFor="tienda-gratis" ayuda="(vacío = nunca)">
              Domicilio gratis si el pedido pasa de
            </Etiqueta>
            <Dinero id="tienda-gratis" valor={gratisSobre} alCambiar={setGratisSobre} />
          </div>
        </div>
        <p className="text-xs text-stone-500">Si el pedido no pasa de ese valor, el domicilio queda por confirmar con el cliente.</p>
        {guardar.error ? <Alerta>{mensajeDeError(guardar.error)}</Alerta> : null}
        <div className="flex items-center justify-end gap-3">
          {guardar.isSuccess && (
            <span className="flex items-center gap-1.5 text-sm font-bold text-bosque-700">
              <CircleCheck className="size-4" aria-hidden /> Cambios guardados
            </span>
          )}
          <Boton type="submit" variante="secundario" cargando={guardar.isPending}>
            Guardar tienda
          </Boton>
        </div>
      </form>
    </Tarjeta>
  );
}
