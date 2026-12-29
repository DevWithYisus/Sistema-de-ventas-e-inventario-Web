DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM pg_namespace WHERE nspname = 'identidad') THEN
        CREATE SCHEMA identidad;
    END IF;
END $EF$;
CREATE TABLE IF NOT EXISTS identidad.__ef_migrations_history (
    "MigrationId" character varying(150) NOT NULL,
    "ProductVersion" character varying(32) NOT NULL,
    CONSTRAINT "PK___ef_migrations_history" PRIMARY KEY ("MigrationId")
);

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112021241_InicialIdentidad') THEN
        IF NOT EXISTS(SELECT 1 FROM pg_namespace WHERE nspname = 'identidad') THEN
            CREATE SCHEMA identidad;
        END IF;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112021241_InicialIdentidad') THEN
    CREATE TABLE identidad.negocios (
        id uuid NOT NULL,
        codigo character varying(40) NOT NULL,
        nombre character varying(150) NOT NULL,
        activo boolean NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        CONSTRAINT "PK_negocios" PRIMARY KEY (id)
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112021241_InicialIdentidad') THEN
    CREATE TABLE identidad.roles (
        id uuid NOT NULL,
        nombre character varying(60) NOT NULL,
        descripcion character varying(250),
        es_sistema boolean NOT NULL,
        permisos text[] NOT NULL,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        eliminado_en timestamp with time zone,
        CONSTRAINT "PK_roles" PRIMARY KEY (id),
        CONSTRAINT "FK_roles_negocios_tenant_id" FOREIGN KEY (tenant_id) REFERENCES identidad.negocios (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112021241_InicialIdentidad') THEN
    CREATE TABLE identidad.usuarios (
        id uuid NOT NULL,
        email character varying(256) NOT NULL,
        nombre_completo character varying(150) NOT NULL,
        password_hash character varying(500) NOT NULL,
        activo boolean NOT NULL,
        ultimo_acceso timestamp with time zone,
        intentos_fallidos integer NOT NULL,
        bloqueado_hasta timestamp with time zone,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        eliminado_en timestamp with time zone,
        CONSTRAINT "PK_usuarios" PRIMARY KEY (id),
        CONSTRAINT "FK_usuarios_negocios_tenant_id" FOREIGN KEY (tenant_id) REFERENCES identidad.negocios (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112021241_InicialIdentidad') THEN
    CREATE TABLE identidad.usuarios_roles (
        id uuid NOT NULL,
        usuario_id uuid NOT NULL,
        rol_id uuid NOT NULL,
        tenant_id uuid NOT NULL,
        CONSTRAINT "PK_usuarios_roles" PRIMARY KEY (id),
        CONSTRAINT "FK_usuarios_roles_roles_rol_id" FOREIGN KEY (rol_id) REFERENCES identidad.roles (id) ON DELETE RESTRICT,
        CONSTRAINT "FK_usuarios_roles_usuarios_usuario_id" FOREIGN KEY (usuario_id) REFERENCES identidad.usuarios (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112021241_InicialIdentidad') THEN
    CREATE UNIQUE INDEX "IX_negocios_codigo" ON identidad.negocios (codigo);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112021241_InicialIdentidad') THEN
    CREATE UNIQUE INDEX "IX_roles_tenant_id_nombre" ON identidad.roles (tenant_id, nombre) WHERE eliminado_en IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112021241_InicialIdentidad') THEN
    CREATE UNIQUE INDEX "IX_usuarios_tenant_id_email" ON identidad.usuarios (tenant_id, email) WHERE eliminado_en IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112021241_InicialIdentidad') THEN
    CREATE INDEX "IX_usuarios_roles_rol_id" ON identidad.usuarios_roles (rol_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112021241_InicialIdentidad') THEN
    CREATE UNIQUE INDEX "IX_usuarios_roles_usuario_id_rol_id" ON identidad.usuarios_roles (usuario_id, rol_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112021241_InicialIdentidad') THEN
    INSERT INTO identidad.__ef_migrations_history ("MigrationId", "ProductVersion")
    VALUES ('20261112021241_InicialIdentidad', '10.0.14');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112050000_NombreDeUsuario') THEN
    ALTER TABLE identidad.usuarios ADD nombre_usuario character varying(50);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112050000_NombreDeUsuario') THEN
    WITH base AS (
        SELECT id, tenant_id, creado_en,
               left(regexp_replace(lower(split_part(email, '@', 1)), '[^a-z0-9._-]', '', 'g'), 45) AS nombre
        FROM identidad.usuarios
    ),
    normalizado AS (
        SELECT id, tenant_id, creado_en,
               CASE WHEN length(nombre) < 3 THEN 'usuario' ELSE nombre END AS nombre
        FROM base
    ),
    numerado AS (
        SELECT id, nombre,
               row_number() OVER (PARTITION BY tenant_id, nombre ORDER BY creado_en, id) AS n
        FROM normalizado
    )
    UPDATE identidad.usuarios u
    SET nombre_usuario = CASE WHEN x.n = 1 THEN x.nombre ELSE x.nombre || x.n END
    FROM numerado x
    WHERE u.id = x.id;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112050000_NombreDeUsuario') THEN
    ALTER TABLE identidad.usuarios ALTER COLUMN nombre_usuario TYPE character varying(50);
    ALTER TABLE identidad.usuarios ALTER COLUMN nombre_usuario SET NOT NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112050000_NombreDeUsuario') THEN
    ALTER TABLE identidad.usuarios ALTER COLUMN email TYPE character varying(256);
    ALTER TABLE identidad.usuarios ALTER COLUMN email DROP NOT NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112050000_NombreDeUsuario') THEN
    CREATE UNIQUE INDEX "IX_usuarios_tenant_id_nombre_usuario" ON identidad.usuarios (tenant_id, nombre_usuario) WHERE eliminado_en IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM identidad.__ef_migrations_history WHERE "MigrationId" = '20261112050000_NombreDeUsuario') THEN
    INSERT INTO identidad.__ef_migrations_history ("MigrationId", "ProductVersion")
    VALUES ('20261112050000_NombreDeUsuario', '10.0.14');
    END IF;
END $EF$;
COMMIT;

