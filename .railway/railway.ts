// Todo el proyecto de Railway: servicios, disco, variables y horarios. Ver DESPLIEGUE.md.
//   railway config plan     muestra los cambios sin aplicarlos
//   railway config apply    los aplica
// Quitar un recurso de este archivo lo BORRA al aplicar (la base de datos incluida): revisa siempre el plan.
// Aquí no hay claves: Railway genera unas (generator) y conserva las que se pegan en su panel (preserve).
import { defineRailway, image, preserve, project, service, volume } from "railway/iac";

const region = "us-east4-eqdc4a"; // Virginia, la más cercana a Colombia
const clave = (largo: number) => ({ generator: `\${{secret(${largo}, "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789")}}` });

export default defineRailway(() => {
  const datos = volume("postgres-datos", { region, sizeMB: 5000 }); // máximo en Hobby; reducirlo pone en riesgo los datos

  // Sin dominio ni proxy público: solo se llega por la red privada
  const postgres = service("postgres", {
    source: image("postgres:16"),
    replicas: { [region]: 1 },
    volumeMounts: { "/var/lib/postgresql/data": datos },
    deploy: { restartPolicyType: "ALWAYS" },
    env: {
      PGDATA: "/var/lib/postgresql/data/pgdata",
      POSTGRES_PASSWORD: clave(48), // superusuario: solo para sql/00_roles.sql
      VENTAS_OWNER_PASSWORD: clave(48), // migraciones
      VENTAS_APP_PASSWORD: clave(48), // API, sujeta a Row Level Security
      VENTAS_RESPALDO_PASSWORD: clave(48), // copias, solo lectura
    },
  });

  // El código se sube con "railway up" (ver DESPLIEGUE.md)
  const api = service("api", {
    build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
    healthcheck: "/health",
    healthcheckTimeout: 120,
    replicas: { [region]: 1 },
    deploy: { restartPolicyType: "ON_FAILURE", restartPolicyMaxRetries: 10 },
    env: {
      PORT: "8080",
      ConnectionStrings__Default:
        "Host=${{postgres.RAILWAY_PRIVATE_DOMAIN}};Port=5432;Database=sistema_ventas;Username=ventas_app;Password=${{postgres.VENTAS_APP_PASSWORD}}",
      Jwt__Issuer: "mininos-api",
      Jwt__Audience: "mininos-web",
      Jwt__Key: { ...clave(64), isSealed: true },
      Plataforma__Clave: clave(40),
      Cors__OrigenesPermitidos__0: "https://${{web.RAILWAY_PUBLIC_DOMAIN}}",
      ProxyInverso__Habilitado: "true",
      Negocio__ZonaHoraria: "America/Bogota",
    },
  });

  const web = service("web", {
    build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
    healthcheck: "/",
    healthcheckTimeout: 60,
    replicas: { [region]: 1 },
    deploy: { restartPolicyType: "ON_FAILURE", restartPolicyMaxRetries: 10 },
    env: {
      PORT: "8080",
      // Quedan dentro del JavaScript público: nunca pongas secretos en variables VITE_
      VITE_API_URL: "https://${{api.RAILWAY_PUBLIC_DOMAIN}}",
      VITE_CODIGO_NEGOCIO: "mininos",
    },
  });

  // Copia diaria cifrada hacia Cloudflare R2: 08:00 UTC = 3:00 a. m. en Colombia
  const copias = service("copias", {
    build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
    replicas: { [region]: 1 },
    deploy: { cronSchedule: "0 8 * * *", restartPolicyType: "NEVER" },
    env: {
      PGHOST: "${{postgres.RAILWAY_PRIVATE_DOMAIN}}",
      PGDATABASE: "sistema_ventas",
      PGUSER: "ventas_respaldo",
      PGPASSWORD: "${{postgres.VENTAS_RESPALDO_PASSWORD}}",
      R2_BUCKET: "mininos-copias",
      // Se pegan a mano en el panel de Railway
      AGE_PUBLICA: preserve(),
      R2_ENDPOINT: preserve(),
      R2_ACCESS_KEY_ID: preserve(),
      R2_SECRET_ACCESS_KEY: preserve(),
    },
  });

  return project("mininos-pet-shop", { resources: [datos, postgres, api, web, copias] });
});
