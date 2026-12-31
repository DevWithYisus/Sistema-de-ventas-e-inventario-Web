# Minino's Pet Shop: sistema de ventas e inventario

API .NET 10 (Minimal APIs + EF Core) · PostgreSQL 16 en Docker · React 19 + Vite + TypeScript + Tailwind 4 en `frontend/` (sistema interno) y `tienda/` (tienda en línea, pública).
Código, comentarios, mensajes y commits en **español**.

## Reglas de trabajo

- No borrar volúmenes de Docker (`docker compose down -v`, `docker volume rm`, `docker system prune --volumes`) ni hacer `git push` sin preguntar.
- No aplicar cambios en Railway (`railway up`, `railway config apply`) ni crear servicios sin preguntar. Quitar un recurso de `railway.ts` lo borra.
- No subir claves: van en User Secrets (desarrollo) o `.env` (ignorado por git). No imprimirlas en la consola.
- `01_modelo_catalogo_inventario.sql` es solo referencia de diseño: **no ejecutarlo**. Las tablas las crean las migraciones.

## Arquitectura

Monolito modular, multi-negocio (multi-tenant), con un esquema de PostgreSQL por módulo.

```
src/Api/SistemaVentas.Api      Program.cs, Endpoints/, Tenancy/, archivos .http de prueba
src/BuildingBlocks/            Core.Domain, Core.Application, Core.Infrastructure (compartido)
src/Modules/<Módulo>/          Identidad, Catalogo, Inventario, Ventas
    *.Domain                   entidades y reglas de negocio
    *.Application              casos de uso (comandos, consultas, validadores)
    *.Infrastructure           DbContext, migraciones, repositorios, registro del módulo
    *.Contracts                lo que ven los demás módulos (Catalogo e Inventario)
sql/                           seguridad y permisos (se ejecutan después de las migraciones)
tests/                         Ventas, Inventario y Catalogo .UnitTests (xUnit, sin base de datos)
frontend/src/features/         una carpeta por pantalla, con su api.ts
tienda/src/                    página para los clientes: paginas/, carrito/, api/, ui/
```

`Ventas` incluye también pedidos de la tienda en línea, clientes, crédito, abonos, puntos, caja, gastos y dashboard.

### Convenciones del backend

- Un módulo habla con otro **solo** por su `*.Contracts` (`ICatalogoApi`, `IInventarioApi`), nunca por sus entidades ni sus tablas.
- Casos de uso: `ICommandHandler` / `IQueryHandler` que devuelven `Result<T>`. Los errores esperados son `Error.Validation/NotFound/Conflict` con código (`caja.cerrada`), no excepciones. Validación con FluentValidation.
- Los endpoints solo delegan en el handler y convierten con `.ToHttp()` / `.ToCreated()`.
- Todo endpoint exige sesión por defecto; cada uno pide un permiso de `Permisos`.
- IDs con `Guid.CreateVersion7()`, hora con `TimeProvider`, zona horaria `America/Bogota`.
- `TenantDbContext` pone solo: nombres snake_case, filtro por negocio, borrado lógico y auditoría.

### Aislamiento entre negocios

El negocio sale del token JWT (`tenant_id`). Se protege dos veces: filtro global de EF y Row Level Security
(`TenantConnectionInterceptor` fija `app.tenant_id` en cada conexión).

- `ventas_owner`: dueño de las tablas; solo migraciones y scripts SQL.
- `ventas_app`: el que usa la API; sujeto a RLS. No conectar la API con `ventas_owner` ni `postgres`: se saltan RLS.

### Reglas de negocio

- Vender exige una caja abierta.
- `Vender`: valida en memoria → Inventario descuenta stock en su propia transacción → Ventas guarda en otra. Si esta última falla, el stock se devuelve (compensación).
- El kardex es inmutable: `ventas_app` no puede hacer UPDATE ni DELETE.
- Descuentos por línea: porcentaje (redondeado a pesos enteros) o pesos **por unidad**, no ambos. Exigen `ventas.descuento` (solo Administrador), igual que un precio menor al del catálogo. El cálculo está en `VentaDetalle.Crear` y se repite en `frontend/src/features/pos/carrito.ts`: deben coincidir o los pagos no cuadran.
- Crédito y puntos requieren un cliente registrado, no el cliente general.
- Los productos con lotes aún no se pueden vender.
- Las compras de mercancía no son gastos: entran por inventario.
- Tienda en línea: un producto solo se publica si se marca `VisibleEnTienda` (apagado al crear; con lotes no se permite).
- `/api/tienda/{negocio}` es público (sin sesión): solo responden los negocios de `Tienda:Negocios`, nunca devuelve costos ni cantidades, y el negocio lo fija `NegocioDeTiendaFilter`.
- Pedidos: `Pedido` no es una venta; no mueve stock ni caja hasta cobrarlo. `CobrarPedido` y `Vender` comparten `RegistradorDeVentas`. Respeta el precio que vio el cliente, y anular la venta lo deja otra vez por cobrar. El domicilio entra a la venta como línea `Venta.VarianteDomicilio`, que no existe en el catálogo.
- Celular del cliente: obligatorio, sin repetir y guardado como 10 dígitos sin +57 (`Celular.Normalizar`); solo el cliente general y los antiguos pueden no tenerlo. Un pedido se vincula a un cliente (`Pedido.ClienteId`) solo cuando lo decide quien atiende: la tienda pública nunca vincula ni revela si un celular está registrado.
- Domicilio: gratis si el subtotal es MAYOR a `ConfiguracionVentas.DomicilioGratisSobre`; si no, `null` = por confirmar. Solo Bogotá y Soacha (`Pedido.CiudadesDeEntrega`).
- Fotos: `Producto.Imagen` guarda el nombre del archivo, no la URL; se accede por `IAlmacenImagenes`. En desarrollo van a `App_Data/imagenes` (`Imagenes:Carpeta`); en producción aún no hay almacén y subir fotos responde `imagenes.no_configuradas`. Son públicas.

### Frontend

- Todas las llamadas pasan por `solicitar()` de `src/api/cliente.ts`. Datos con TanStack Query.
- Vite reenvía `/api` y `/health` a `http://localhost:5248`, así que no hace falta CORS en desarrollo.
- Los permisos se repiten en `src/auth/permisos.ts` y el menú en `src/layout/navegacion.ts`. Solo ocultan pantallas; la seguridad real es de la API.

### Tienda en línea (`tienda/`)

- Proyecto aparte del frontend: no comparten código y solo usa `/api/tienda/{negocio}`. No lleva sesión ni nada privado.
- El carrito (`carrito/almacen.ts`) guarda ids y el precio visto en `localStorage`; los precios y la disponibilidad se consultan siempre a la API (`useCarrito`).
- `claveDelIntento` repite la `ClaveUnica` mientras el pedido no cambie: reintentar tras una caída de red no lo duplica.
- Horario y responsable de datos personales (Ley 1581) en `negocio.ts`; WhatsApp y domicilio gratis vienen de Configuración → Tienda en línea.

## Comandos (PowerShell, desde la raíz)

```powershell
# Arrancar (Docker Desktop abierto; API y frontend en terminales separadas)
docker compose up -d
dotnet run --project src/Api/SistemaVentas.Api      # http://localhost:5248 (documentación en /scalar)
npm --prefix frontend run dev                       # http://localhost:5173
npm --prefix tienda run dev                         # http://localhost:5174

# Comprobar cambios
dotnet build SistemaVentas.slnx
dotnet test SistemaVentas.slnx
npm --prefix frontend run build                     # tipos + compilación
npm --prefix tienda run build
```

Si la API está corriendo, `dotnet build` falla en Windows porque los DLL están en uso: detenerla antes.

### Migraciones

```powershell
# Crear (ejemplo: módulo Ventas)
dotnet ef migrations add NombreDelCambio -p src/Modules/Ventas/Ventas.Infrastructure -s src/Api/SistemaVentas.Api -c VentasDbContext -o Persistence/Migrations

# Aplicar todas
foreach ($m in 'Identidad','Catalogo','Inventario','Ventas') {
  dotnet ef database update -p "src/Modules/$m/$m.Infrastructure" -s src/Api/SistemaVentas.Api -c "${m}DbContext"
}

# SIEMPRE después de crear tablas: permisos y RLS (se puede repetir)
Get-Content -Raw sql/02_seguridad_tenant.sql | docker exec -i ventas_db psql -v ON_ERROR_STOP=1 -U ventas_owner -d sistema_ventas
```

`dotnet ef` se conecta como `ventas_owner` / `owner_dev`; para otra base, definir `VENTAS_MIGRATIONS_CONNECTION`.
Un módulo nuevo debe agregar su esquema al arreglo de `02_seguridad_tenant.sql`.

### Agregar un permiso

1. `Permisos.cs` (constante y `Todos`) y, si aplica, `RolesSistema` en `Rol.cs`.
2. `frontend/src/auth/permisos.ts`.
3. Script `sql/0N_...sql` para los negocios que ya existen (como 03 a 07). Los nuevos lo reciben solos.
4. Cerrar sesión y volver a entrar: los permisos viajan en el token.

## Instalar en un computador nuevo

Requisitos: SDK .NET 10, Node 20+, Docker Desktop y `dotnet tool install -g dotnet-ef --version 10.0.14`.

1. `docker compose up -d`
2. Crear roles y base (en producción, `sql/00_roles.sql`). Ejecutar como `postgres` (`docker exec -it ventas_db psql -U postgres`):
   ```sql
   CREATE ROLE ventas_owner LOGIN PASSWORD 'owner_dev';
   CREATE ROLE ventas_app   LOGIN PASSWORD '<clave>' NOSUPERUSER NOBYPASSRLS;
   CREATE DATABASE sistema_ventas OWNER ventas_owner;
   ```
3. User Secrets (`dotnet user-secrets set "<nombre>" "<valor>" --project src/Api/SistemaVentas.Api`):
   - `ConnectionStrings:Default`: `Host=localhost;Port=5432;Database=sistema_ventas;Username=ventas_app;Password=<clave>`
   - `Jwt:Issuer`: `mininos-api` · `Jwt:Audience`: `mininos-web` · `Jwt:Key`: 32+ caracteres aleatorios
   - `Plataforma:Clave`: 16+ caracteres aleatorios
4. Aplicar las migraciones y `sql/02_seguridad_tenant.sql` (arriba). Los scripts 03 a 07 solo hacen falta con negocios antiguos.
5. `npm --prefix frontend ci` y `npm --prefix tienda ci`
6. Crear el negocio: `POST /api/plataforma/negocios` con la cabecera `X-Plataforma-Key` (ejemplo en `identidad.http`).

`.env` solo lo usa la API en contenedor (`docker compose --profile api up --build`); su `VENTAS_APP_PASSWORD` debe ser la clave real de `ventas_app`.
Producción: Railway, definido en `.railway/railway.ts` (sin claves). Ver `DESPLIEGUE.md`. Tras una migración, regenerar `sql/deploy/`.

Negocio de prueba local: `mininos` · usuario `admin` · contraseña `Admin12345` (solo desarrollo).
