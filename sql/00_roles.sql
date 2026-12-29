-- =====================================================================
-- Roles del sistema. EJECUTAR COMO postgres, una vez, ANTES de las migraciones.
-- Es idempotente: si el rol existe, solo le actualiza la contraseña.
-- Las claves llegan como variables de entorno, nunca escritas aquí:
--   VENTAS_OWNER_PASSWORD, VENTAS_APP_PASSWORD, VENTAS_RESPALDO_PASSWORD
-- La base se crea aparte: CREATE DATABASE sistema_ventas OWNER ventas_owner;
-- =====================================================================
\set ON_ERROR_STOP on
\getenv owner_clave VENTAS_OWNER_PASSWORD
\getenv app_clave VENTAS_APP_PASSWORD
\getenv respaldo_clave VENTAS_RESPALDO_PASSWORD

SELECT format('CREATE ROLE %I', r)
FROM unnest(ARRAY['ventas_owner', 'ventas_app', 'ventas_respaldo']) AS r
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r)
\gexec

-- Dueño de las tablas: solo migraciones y scripts
ALTER ROLE ventas_owner LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE PASSWORD :'owner_clave';

-- La API: sujeta a Row Level Security
ALTER ROLE ventas_app LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE PASSWORD :'app_clave';

-- Copias de seguridad: lee todos los negocios (por eso BYPASSRLS), pero no puede escribir
ALTER ROLE ventas_respaldo LOGIN NOSUPERUSER BYPASSRLS NOCREATEDB NOCREATEROLE PASSWORD :'respaldo_clave';
ALTER ROLE ventas_respaldo SET default_transaction_read_only = on;
GRANT pg_read_all_data TO ventas_respaldo;
