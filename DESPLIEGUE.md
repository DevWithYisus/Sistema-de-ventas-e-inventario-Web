# Despliegue (Minino's Pet Shop)

El sistema está publicado en **Railway** (sección 5). Las secciones 1 a 4 sirven para cualquier hosting.

## 1. Variables de entorno

En producción no hay User Secrets: todo va en variables de entorno del hosting.
El doble guion bajo `__` equivale a `:` en la configuración de .NET.

| Variable | Ejemplo | Obligatoria |
|---|---|---|
| `ConnectionStrings__Default` | `Host=...;Port=5432;Database=sistema_ventas;Username=ventas_app;Password=...;SSL Mode=Require` | Sí |
| `Jwt__Issuer` | `mininos-api` | Sí |
| `Jwt__Audience` | `mininos-web` | Sí |
| `Jwt__Key` | 32+ caracteres aleatorios | Sí |
| `Jwt__MinutosExpiracion` | `60` | No (60) |
| `Plataforma__Clave` | 16+ caracteres aleatorios | Sí, para crear negocios |
| `Cors__OrigenesPermitidos__0` | `https://app.mininos.com` (dominio del frontend) | Si el frontend está en otro dominio |
| `ProxyInverso__Habilitado` | `true` | Sí en Render, Railway, Azure, Fly, Nginx… |
| `Negocio__ZonaHoraria` | `America/Bogota` | No (Bogotá) |

> **Importante:** la clave de plataforma que aparece en `identidad.http` ya está en GitHub.
> En producción usa una distinta. Genera claves con PowerShell:
> `[Convert]::ToBase64String((1..48 | % { Get-Random -Max 256 }))`

La API usa siempre `ventas_app` (sin permisos para crear tablas, con Row Level Security).
Las migraciones se aplican con `ventas_owner`.

## 2. Base de datos (primera vez y en cada versión nueva)

La primera vez, como `postgres`, ejecuta `sql/00_roles.sql` (crea `ventas_owner`, `ventas_app` y `ventas_respaldo` con las claves
de las variables de entorno) y crea la base: `CREATE DATABASE sistema_ventas OWNER ventas_owner;`

Los scripts de `sql/deploy/` están en el repositorio. Vuelve a generarlos cuando agregues una migración.

Genera scripts SQL idempotentes (se pueden ejecutar varias veces sin romper nada), desde la raíz del repo:

```powershell
$api = "src/Api/SistemaVentas.Api"
dotnet ef migrations script --idempotent -p src/Modules/Identidad/Identidad.Infrastructure  -s $api -c IdentidadDbContext  -o sql/deploy/1_identidad.sql
dotnet ef migrations script --idempotent -p src/Modules/Catalogo/Catalogo.Infrastructure    -s $api -c CatalogoDbContext   -o sql/deploy/2_catalogo.sql
dotnet ef migrations script --idempotent -p src/Modules/Inventario/Inventario.Infrastructure -s $api -c InventarioDbContext -o sql/deploy/3_inventario.sql
dotnet ef migrations script --idempotent -p src/Modules/Ventas/Ventas.Infrastructure        -s $api -c VentasDbContext     -o sql/deploy/4_ventas.sql
```

Ejecútalos **como `ventas_owner`** en este orden:

1. `sql/deploy/1_identidad.sql` … `4_ventas.sql`
2. `sql/02_seguridad_tenant.sql` (permisos de `ventas_app` + Row Level Security)
3. `sql/03_permiso_reportes.sql`, `sql/04_permisos_clientes.sql`, `sql/05_permisos_caja_gastos.sql`, `sql/06_permiso_descuentos.sql` y `sql/07_permiso_pedidos.sql` (solo si ya había negocios creados antes)
4. Con un administrador: `POST /api/ventas/inicializar` (solo negocios creados antes del módulo de clientes)

## 3. Imagen Docker

```bash
docker build -t mininos-api .
```

Escucha en el puerto **8080**. Probar todo localmente igual que en producción:

```bash
cp .env.example .env          # y cambia los valores
docker compose --profile api up --build
```

## 4. Verificación

- `GET /health` → `Healthy` (sin token). Configúralo como *health check* en el hosting.
- `POST /api/auth/login` → token.
- `GET /api/dashboard` con el token de un administrador → métricas.

Scalar (`/scalar`) solo está disponible en Desarrollo.

## 5. Railway

| Servicio | Qué es | Dirección |
|---|---|---|
| `web` | Frontend (Caddy, `frontend/Dockerfile`) | https://web-production-ae155a43.up.railway.app |
| `api` | API .NET (`Dockerfile`) | https://api-production-a0dd84e6.up.railway.app |
| `postgres` | PostgreSQL 16 con disco `postgres-datos` | Solo red privada, sin acceso desde internet |
| `copias` | Copia diaria cifrada hacia Cloudflare R2 (`deploy/copias/`) | Sin dirección, corre a las 3:00 a. m. (Colombia) |

Toda la configuración (servicios, disco, variables, horario) está en `.railway/railway.ts`. No contiene claves:
Railway las genera y se ven en su panel. `Jwt__Key` está sellada, nadie puede leerla.

> `railway.json` no se usa: Railway deja de leerlo el 2027-01-01.

### Publicar una versión nueva

```powershell
railway login                                                     # solo la primera vez
railway link                                                      # proyecto mininos-pet-shop, entorno production
railway up --service api --detach
railway up frontend --path-as-root --service web --detach
railway up deploy/copias --path-as-root --service copias --detach # solo si cambió deploy/copias
```

Si hay migraciones, **aplícalas antes** de subir la API (abajo). Subir código no aplica migraciones ni depende de GitHub.

### Cambiar la configuración

```powershell
npm --prefix .railway ci
railway config plan      # revisa: "0 to destroy"
railway config apply
```

Quitar un recurso de `railway.ts` lo **borra** al aplicar, incluida la base de datos.
Si cambian los dominios de `api` o `web`, vuelve a subir `web`: la dirección de la API queda dentro de su JavaScript.

### Ejecutar SQL (Git Bash)

La base no está abierta a internet: se entra por SSH con una llave registrada (`railway ssh keys add`).

```bash
rq(){ railway ssh --service postgres -i ~/.ssh/railway_mininos -- psql -v ON_ERROR_STOP=1 -U "$1" -d "$2"; }
rq ventas_owner sistema_ventas < sql/deploy/4_ventas.sql         # migraciones: siempre como ventas_owner
rq ventas_owner sistema_ventas < sql/02_seguridad_tenant.sql     # siempre después de crear tablas
```

Railway no publica la huella de `ssh.railway.com`. La que se aceptó aquí es
`SHA256:+S1xg92FrnHz6pY3bpkmh1OGtWQGNANXilPzlxA7B1g` (ED25519), la misma que reportan otros usuarios en su foro.

### Crear un negocio

Ejecútalo en tu propia ventana de PowerShell. Pide la clave de plataforma y la contraseña ocultas; no quedan guardadas.

```powershell
powershell -ExecutionPolicy Bypass -File scripts\crear-negocio.ps1 -Api https://api-production-a0dd84e6.up.railway.app
```

La clave de plataforma está en Railway: servicio `api` → **Variables** → `Plataforma__Clave`.

### Copias de seguridad

Cada día se hace un `pg_dump` completo con `ventas_respaldo` (solo lectura), se comprueba, se cifra con
[age](https://age-encryption.org) y se sube al bucket `mininos-copias` de Cloudflare R2.
Railway solo tiene la clave pública: puede cifrar, pero no leer las copias. **Sin la clave privada no se pueden restaurar**;
guárdala en un gestor de contraseñas, fuera de este computador.

Variables que se pegan a mano en el servicio `copias`: `AGE_PUBLICA`, `R2_ENDPOINT` (sin el nombre del bucket al final),
`R2_ACCESS_KEY_ID` y `R2_SECRET_ACCESS_KEY`.

```powershell
railway cron run --service copias --yes      # hacer una copia ahora
railway cron list --service copias           # últimas ejecuciones
railway logs --service copias                # debe terminar en "OK: sistema_ventas_..."
```

Revisa una vez al mes que haya un archivo reciente en el bucket.

**Restaurar** (Git Bash, en una base nueva; nunca encima de la que está en uso). Descarga el archivo desde el panel de R2:

```bash
docker build -t mininos-copias deploy/copias
MSYS_NO_PATHCONV=1 docker run -i --rm --entrypoint age -v "$(cygpath -w ~/mininos-clave-copias.txt):/clave:ro" mininos-copias -d -i /clave < copia.dump.age > copia.dump
docker exec ventas_db createdb -U postgres -O ventas_owner restaurada
docker exec -i ventas_db pg_restore -U postgres -d restaurada --exit-on-error < copia.dump
```

El servidor de destino necesita antes los roles de `sql/00_roles.sql`. Borra `copia.dump` al terminar: no está cifrado.

Restauración probada el 2026-12-28 con una copia real descargada de R2: 34 tablas idénticas a producción, fila por fila.

### Costo

Hobby cuesta 5 USD al mes e incluye 5 USD de consumo. En reposo se estiman unos 3 USD.
Configura un aviso en https://railway.com/workspace/usage. El límite máximo (*hard limit*) apaga todo el sistema al alcanzarse.
