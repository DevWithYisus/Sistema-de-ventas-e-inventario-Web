import { config } from "../config";

const pesos = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

const pesosCompacto = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  notation: "compact",
  maximumFractionDigits: 1,
});

const numero = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });
const porcentaje = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });

/** $ 1.250.000 */
export const formatearPesos = (valor: number) => pesos.format(valor);

/** $ 1,3 M (para ejes de gráficos) */
export const formatearPesosCompacto = (valor: number) => pesosCompacto.format(valor);

export const formatearNumero = (valor: number) => numero.format(valor);

/** "Desc. 10 %", o "Desc. $ 2.000 c/u" si se dio en pesos (porcentaje en 0). */
export const textoDescuento = (porcentajeDado: number, descuento: number, cantidad: number) =>
  porcentajeDado > 0 ? `Desc. ${formatearNumero(porcentajeDado)} %` : `Desc. ${formatearPesos(descuento / cantidad)} c/u`;

/** 12,5 % */
export const formatearPorcentaje = (valor: number) => `${porcentaje.format(valor)} %`;

/**
 * Convierte "2026-11-11" (DateOnly del backend) en fecha local sin corrimientos:
 * new Date("2026-11-11") la tomaría como medianoche UTC, que en Colombia es el día anterior.
 */
export function fechaDesdeDateOnly(texto: string): Date {
  const [anio, mes, dia] = texto.split("-").map(Number);
  return new Date(anio, mes - 1, dia);
}

const diaLargo = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long" });
const diaCorto = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short" });
const diaSemanaCorto = new Intl.DateTimeFormat("es-CO", { weekday: "short", day: "numeric", month: "short" });

/** "miércoles, 11 de noviembre" */
export const formatearDiaLargo = (fecha: string) => diaLargo.format(fechaDesdeDateOnly(fecha));

/** "11 nov" */
export const formatearDiaCorto = (fecha: string) => diaCorto.format(fechaDesdeDateOnly(fecha)).replace(".", "");

/** "mié, 11 nov" */
export const formatearDiaSemana = (fecha: string) => diaSemanaCorto.format(fechaDesdeDateOnly(fecha));

const fechaHora = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: config.zonaHoraria,
});

/** Fecha y hora de un instante (DateTimeOffset) en la hora de Colombia: "11 nov, 9:15 p. m." */
export const formatearFechaHora = (instante: string) => fechaHora.format(new Date(instante));

/** Primer nombre para el saludo. */
export const primerNombre = (nombreCompleto: string) => nombreCompleto.trim().split(/\s+/)[0] ?? "";

const hora = new Intl.DateTimeFormat("es-CO", { hour: "numeric", minute: "2-digit", timeZone: config.zonaHoraria });
const fechaHoraLarga = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: config.zonaHoraria,
});

/** "9:15 p. m." en la hora de Colombia */
export const formatearHora = (instante: string) => hora.format(new Date(instante));

/** "12/11/2026, 9:15 p. m." (para la tirilla) */
export const formatearFechaHoraLarga = (instante: string) => fechaHoraLarga.format(new Date(instante));

// ---------- Fechas del calendario (DateOnly "aaaa-mm-dd") en la hora de Colombia ----------

const isoLocal = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: config.zonaHoraria,
});

/** Hoy en Colombia como "aaaa-mm-dd" (aunque el equipo tenga otra zona horaria). */
export const hoyLocal = () => isoLocal.format(new Date());

const dosDigitos = (n: number) => String(n).padStart(2, "0");

/** Primer y último día del mes de una fecha "aaaa-mm-dd" (desplazado `meses` hacia atrás o adelante). */
export function rangoDelMes(fecha: string, meses = 0): { desde: string; hasta: string } {
  const [anio, mes] = fecha.split("-").map(Number);
  const inicio = new Date(anio, mes - 1 + meses, 1);
  const fin = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0);
  const iso = (d: Date) => `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}`;
  return { desde: iso(inicio), hasta: iso(fin) };
}

/** Desfase de la zona del negocio en una fecha, como "-05:00". */
function desfaseNegocio(fecha: string): string {
  const partes = new Intl.DateTimeFormat("en-US", { timeZone: config.zonaHoraria, timeZoneName: "longOffset" })
    .formatToParts(new Date(`${fecha}T12:00:00Z`));
  const texto = partes.find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  return texto === "GMT" ? "Z" : texto.replace("GMT", "");
}

/** Inicio (00:00) o fin (23:59:59.999) de un día "aaaa-mm-dd" en la hora del negocio, en ISO con desfase. */
export const inicioDelDia = (fecha: string) => `${fecha}T00:00:00${desfaseNegocio(fecha)}`;
export const finDelDia = (fecha: string) => `${fecha}T23:59:59.999${desfaseNegocio(fecha)}`;

/** Día ("aaaa-mm-dd") en la hora del negocio de un instante ISO. */
export const diaLocal = (instante: string) => isoLocal.format(new Date(instante));
