import { Bike } from "lucide-react";
import type { InfoTienda } from "../api/tienda";
import { enumerar, formatearPesos } from "../formato";

/** Cuánto falta para el domicilio gratis. Es gratis si el pedido vale MÁS que el límite, no igual. */
export function DomicilioGratis({ info, subtotal }: { info: InfoTienda; subtotal: number }) {
  const limite = info.domicilioGratisSobre;
  if (limite === null) return null;

  const gratis = subtotal > limite;
  const falta = limite - subtotal;

  return (
    <div className="rounded-2xl bg-bosque-50 p-4 text-sm text-bosque-900">
      <p className="flex items-start gap-2 font-bold">
        <Bike className="mt-0.5 size-5 shrink-0" aria-hidden />
        {gratis
          ? `Tu domicilio es gratis en ${enumerar(info.ciudades)}.`
          : falta > 0
            ? `Agrega más de ${formatearPesos(falta)} y tu domicilio es gratis.`
            : "Agrega un producto más y tu domicilio es gratis."}
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-bosque-200" aria-hidden>
        <div className="h-full rounded-full bg-bosque-600" style={{ width: `${gratis ? 100 : Math.min(97, (subtotal / limite) * 100)}%` }} />
      </div>
    </div>
  );
}
