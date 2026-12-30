-- =====================================================================
-- Agrega el permiso nuevo 'pedidos.gestionar' (pedidos de la tienda en línea)
-- a los roles Administrador y Vendedor de los negocios que ya existían.
-- Los negocios nuevos lo reciben solos. EJECUTAR COMO ventas_owner. Es idempotente.
-- Después, los usuarios deben cerrar sesión y volver a entrar
-- (los permisos viajan dentro del token).
-- =====================================================================
UPDATE identidad.roles
SET permisos = array_append(permisos, 'pedidos.gestionar')
WHERE es_sistema
  AND nombre IN ('Administrador', 'Vendedor')
  AND NOT ('pedidos.gestionar' = ANY (permisos));
