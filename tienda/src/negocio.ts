/**
 * Datos del negocio que no están en el sistema interno.
 * El nombre, el WhatsApp, las ciudades y el domicilio gratis sí vienen de la API (Configuración → Tienda en línea).
 */
export const negocio = {
  // Con espacios que no se parten (\u00a0): la hora no queda en dos líneas
  horario: "9:00\u00a0a.\u00a0m. a 6:00\u00a0p.\u00a0m.",

  /**
   * Responsable de los datos personales: la Ley 1581 de 2012 exige publicarlo.
   * Mientras algo esté en null, la página de datos personales avisa que está incompleta.
   */
  responsable: {
    /** Nombre completo o razón social, con cédula o NIT. */
    nombre: null as string | null,
    direccion: null as string | null,
    correo: null as string | null,
  },

  /** Fecha desde la que rige la política de datos personales. */
  politicaVigenteDesde: "30 de diciembre de 2026",
} as const;
