import { useEffect, useState } from "react";
import { Check, ShoppingBag } from "lucide-react";
import { useInfoTienda, type Producto, type Variante } from "../api/tienda";
import { Boton } from "../ui/Boton";
import { agregar, MAXIMO_LINEAS } from "./almacen";

interface Props {
  producto: Producto;
  variante: Variante;
  cantidad?: number;
  className?: string;
}

export function BotonAgregar({ producto, variante, cantidad = 1, className }: Props) {
  const maximo = useInfoTienda().data?.cantidadMaxima ?? 50;
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 2000);
    return () => clearTimeout(t);
  }, [aviso]);

  return (
    <Boton
      className={className}
      disabled={!variante.disponible}
      aria-label={aviso ? undefined : `Agregar ${producto.nombre} al carrito`}
      onClick={() =>
        setAviso(agregar(producto, variante, cantidad, maximo) ? "Agregado" : `Máximo ${MAXIMO_LINEAS} productos`)
      }
    >
      {aviso === "Agregado" ? <Check className="size-5" aria-hidden /> : <ShoppingBag className="size-4" aria-hidden />}
      <span aria-live="polite">{aviso ?? "Agregar"}</span>
    </Boton>
  );
}
