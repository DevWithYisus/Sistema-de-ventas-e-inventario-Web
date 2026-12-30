import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Camera, ImagePlus, Trash2 } from "lucide-react";
import { mensajeDeError, urlDeImagen } from "../../api/cliente";
import { Alerta } from "../../ui/Alerta";
import { Boton } from "../../ui/Boton";
import { reducirFoto } from "../../utils/imagen";

/** undefined = sin cambios; null = quitar la foto; Blob = foto nueva (ya reducida). */
export type CambioDeFoto = Blob | null | undefined;

interface Props {
  actual: string | null;
  cambio: CambioDeFoto;
  alCambiar: (cambio: CambioDeFoto) => void;
  deshabilitado?: boolean;
}

export function CampoFoto({ actual, cambio, alCambiar, deshabilitado }: Props) {
  const camara = useRef<HTMLInputElement>(null);
  const galeria = useRef<HTMLInputElement>(null);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);

  useEffect(() => {
    if (!cambio) {
      setVistaPrevia(null);
      return;
    }
    const url = URL.createObjectURL(cambio);
    setVistaPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [cambio]);

  async function alElegir(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (!archivo) return;

    setError(null);
    setProcesando(true);
    try {
      alCambiar(await reducirFoto(archivo));
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setProcesando(false);
    }
  }

  const imagen = cambio === undefined ? (actual ? urlDeImagen(actual) : null) : vistaPrevia;
  const bloqueado = deshabilitado || procesando;

  return (
    <div>
      <span className="mb-1.5 block text-sm font-bold text-stone-700">
        Foto <span className="font-normal text-stone-500">(opcional)</span>
      </span>
      <div className="flex items-center gap-4">
        <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-stone-50 ring-1 ring-stone-200">
          {imagen ? (
            <img src={imagen} alt="Foto del producto" className="size-full bg-white object-contain" />
          ) : (
            <ImagePlus className="size-7 text-stone-400" aria-hidden />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {/* En el computador "capture" no abre la cámara: ahí basta con elegir el archivo */}
          <Boton
            type="button"
            variante="secundario"
            className="sm:hidden"
            icono={<Camera className="size-4" aria-hidden />}
            disabled={bloqueado}
            onClick={() => camara.current?.click()}
          >
            Tomar foto
          </Boton>
          <Boton
            type="button"
            variante="secundario"
            icono={<ImagePlus className="size-4" aria-hidden />}
            cargando={procesando}
            disabled={bloqueado}
            onClick={() => galeria.current?.click()}
          >
            {imagen ? "Cambiar foto" : "Elegir foto"}
          </Boton>
          {imagen && (
            <Boton
              type="button"
              variante="fantasma"
              icono={<Trash2 className="size-4" aria-hidden />}
              disabled={bloqueado}
              onClick={() => alCambiar(actual ? null : undefined)}
            >
              Quitar
            </Boton>
          )}
        </div>
      </div>
      <input ref={camara} type="file" accept="image/*" capture="environment" hidden aria-label="Tomar foto" onChange={(e) => void alElegir(e)} />
      <input
        ref={galeria}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        aria-label="Elegir foto"
        onChange={(e) => void alElegir(e)}
      />
      {error && (
        <div className="mt-2">
          <Alerta>{error}</Alerta>
        </div>
      )}
    </div>
  );
}
