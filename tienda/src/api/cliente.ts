import { config } from "../config";

/** Error de la API con el código y el mensaje en español que envía el backend (ProblemDetails). */
export class ApiError extends Error {
  readonly estado: number;
  readonly codigo: string;

  constructor(estado: number, codigo: string, mensaje: string) {
    super(mensaje);
    this.name = "ApiError";
    this.estado = estado;
    this.codigo = codigo;
  }
}

/** Llama a la API pública de la tienda. `ruta` es lo que va después de /api/tienda/{negocio}. */
export async function solicitar<T>(ruta: string, opciones: { cuerpo?: unknown; senal?: AbortSignal } = {}): Promise<T> {
  const conCuerpo = opciones.cuerpo !== undefined;
  let respuesta: Response;
  try {
    respuesta = await fetch(`${config.apiUrl}/api/tienda/${encodeURIComponent(config.codigoNegocio)}${ruta}`, {
      method: conCuerpo ? "POST" : "GET",
      headers: { Accept: "application/json", ...(conCuerpo && { "Content-Type": "application/json" }) },
      body: conCuerpo ? JSON.stringify(opciones.cuerpo) : undefined,
      signal: opciones.senal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "red.sin_conexion", "No pudimos conectarnos. Revisa tu internet e inténtalo de nuevo.");
  }

  if (respuesta.ok) return (await respuesta.json()) as T;

  const problema = (await respuesta.json().catch(() => null)) as { detail?: string; codigo?: string } | null;
  throw new ApiError(
    respuesta.status,
    problema?.codigo ?? `http.${respuesta.status}`,
    respuesta.status === 429
      ? "Hiciste muchos intentos seguidos. Espera unos minutos y vuelve a intentarlo."
      : respuesta.status < 500 && problema?.detail
        ? problema.detail
        : "Tuvimos un problema. Inténtalo de nuevo en unos momentos.",
  );
}

/** Dirección completa de una foto: la API la devuelve relativa en desarrollo y absoluta en producción. */
export const urlDeImagen = (url: string) => (url.startsWith("/") ? `${config.apiUrl}${url}` : url);

export const mensajeDeError = (error: unknown) =>
  error instanceof ApiError ? error.message : "Ocurrió un error inesperado. Inténtalo de nuevo.";
