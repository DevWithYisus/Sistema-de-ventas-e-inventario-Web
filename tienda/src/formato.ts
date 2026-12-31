const pesos = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

/** $ 1.250.000 */
export const formatearPesos = (valor: number) => pesos.format(valor);

/** "3203287430" → "320 328 7430" */
export const formatearCelular = (celular: string) => celular.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3");

/** Igual que Celular.Normalizar de la API: 10 dígitos que empiezan por 3, o null. */
export function normalizarCelular(texto: string): string | null {
  let digitos = texto.replace(/\D/g, "");
  if (digitos.length === 12 && digitos.startsWith("57")) digitos = digitos.slice(2);
  return /^3\d{9}$/.test(digitos) ? digitos : null;
}

/** "Bogotá y Soacha" */
export const enumerar = (textos: string[]) => new Intl.ListFormat("es", { type: "conjunction" }).format(textos);

export const enlaceWhatsapp = (celular: string, mensaje: string) =>
  `https://wa.me/57${celular}?text=${encodeURIComponent(mensaje)}`;
