const LADO_MAXIMO = 1000;
const CALIDAD = 0.82;

/** Reduce la foto antes de subirla: una de 5 MB del celular queda en unos 100-200 KB. */
export async function reducirFoto(archivo: File): Promise<Blob> {
  let original: ImageBitmap;
  try {
    // from-image: respeta la orientación con la que se tomó la foto
    original = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  } catch {
    throw new Error("No se pudo leer la foto. Usa una imagen JPG, PNG o WebP.");
  }

  try {
    const escala = Math.min(1, LADO_MAXIMO / Math.max(original.width, original.height));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.max(1, Math.round(original.width * escala));
    lienzo.height = Math.max(1, Math.round(original.height * escala));

    const contexto = lienzo.getContext("2d");
    if (!contexto) throw new Error("Este navegador no puede procesar la foto.");

    // Fondo blanco para las imágenes transparentes (JPG no tiene transparencia)
    contexto.fillStyle = "#fff";
    contexto.fillRect(0, 0, lienzo.width, lienzo.height);
    contexto.imageSmoothingQuality = "high";
    contexto.drawImage(original, 0, 0, lienzo.width, lienzo.height);

    // Safari no siempre sabe crear WebP y devuelve PNG, que pesa mucho más: en ese caso, JPG
    const webp = await exportar(lienzo, "image/webp");
    return webp.type === "image/webp" ? webp : await exportar(lienzo, "image/jpeg");
  } finally {
    original.close();
  }
}

function exportar(lienzo: HTMLCanvasElement, tipo: string): Promise<Blob> {
  return new Promise((resolver, rechazar) =>
    lienzo.toBlob((b) => (b ? resolver(b) : rechazar(new Error("No se pudo procesar la foto."))), tipo, CALIDAD),
  );
}
