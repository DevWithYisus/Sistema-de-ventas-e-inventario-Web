DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM pg_namespace WHERE nspname = 'inventario') THEN
        CREATE SCHEMA inventario;
    END IF;
END $EF$;
CREATE TABLE IF NOT EXISTS inventario.__ef_migrations_history (
    "MigrationId" character varying(150) NOT NULL,
    "ProductVersion" character varying(32) NOT NULL,
    CONSTRAINT "PK___ef_migrations_history" PRIMARY KEY ("MigrationId")
);

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
        IF NOT EXISTS(SELECT 1 FROM pg_namespace WHERE nspname = 'inventario') THEN
            CREATE SCHEMA inventario;
        END IF;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE TABLE inventario.almacenes (
        id uuid NOT NULL,
        codigo character varying(20) NOT NULL,
        nombre character varying(120) NOT NULL,
        direccion character varying(250),
        es_principal boolean NOT NULL,
        activo boolean NOT NULL,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        eliminado_en timestamp with time zone,
        CONSTRAINT "PK_almacenes" PRIMARY KEY (id)
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE TABLE inventario.consecutivos (
        id uuid NOT NULL,
        clave character varying(50) NOT NULL,
        ultimo bigint NOT NULL,
        tenant_id uuid NOT NULL,
        CONSTRAINT "PK_consecutivos" PRIMARY KEY (id)
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE TABLE inventario.lotes (
        id uuid NOT NULL,
        variante_id uuid NOT NULL,
        codigo_lote character varying(60) NOT NULL,
        fecha_fabricacion date,
        fecha_vencimiento date,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        eliminado_en timestamp with time zone,
        CONSTRAINT "PK_lotes" PRIMARY KEY (id)
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE TABLE inventario.tipos_movimiento (
        id uuid NOT NULL,
        codigo character varying(30) NOT NULL,
        nombre character varying(100) NOT NULL,
        naturaleza character varying(10) NOT NULL,
        afecta_costo boolean NOT NULL,
        es_sistema boolean NOT NULL,
        activo boolean NOT NULL,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        eliminado_en timestamp with time zone,
        CONSTRAINT "PK_tipos_movimiento" PRIMARY KEY (id)
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE TABLE inventario.existencias (
        id uuid NOT NULL,
        almacen_id uuid NOT NULL,
        variante_id uuid NOT NULL,
        lote_id uuid,
        cantidad numeric(18,4) NOT NULL,
        cantidad_reservada numeric(18,4) NOT NULL,
        costo_promedio numeric(18,4) NOT NULL,
        ultima_secuencia bigint NOT NULL,
        actualizado_en timestamp with time zone NOT NULL,
        tenant_id uuid NOT NULL,
        CONSTRAINT "PK_existencias" PRIMARY KEY (id),
        CONSTRAINT ck_existencias_reservada CHECK (cantidad_reservada >= 0),
        CONSTRAINT "FK_existencias_almacenes_almacen_id" FOREIGN KEY (almacen_id) REFERENCES inventario.almacenes (id) ON DELETE RESTRICT,
        CONSTRAINT "FK_existencias_lotes_lote_id" FOREIGN KEY (lote_id) REFERENCES inventario.lotes (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE TABLE inventario.movimientos (
        id uuid NOT NULL,
        numero character varying(30) NOT NULL,
        tipo_movimiento_id uuid NOT NULL,
        tipo_codigo character varying(30) NOT NULL,
        naturaleza character varying(10) NOT NULL,
        afecta_costo boolean NOT NULL,
        fecha timestamp with time zone NOT NULL,
        almacen_origen_id uuid,
        almacen_destino_id uuid,
        origen_tipo character varying(30),
        origen_id uuid,
        observacion character varying(500),
        estado character varying(15) NOT NULL,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        CONSTRAINT "PK_movimientos" PRIMARY KEY (id),
        CONSTRAINT "FK_movimientos_almacenes_almacen_destino_id" FOREIGN KEY (almacen_destino_id) REFERENCES inventario.almacenes (id) ON DELETE RESTRICT,
        CONSTRAINT "FK_movimientos_almacenes_almacen_origen_id" FOREIGN KEY (almacen_origen_id) REFERENCES inventario.almacenes (id) ON DELETE RESTRICT,
        CONSTRAINT "FK_movimientos_tipos_movimiento_tipo_movimiento_id" FOREIGN KEY (tipo_movimiento_id) REFERENCES inventario.tipos_movimiento (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE TABLE inventario.movimiento_detalles (
        id uuid NOT NULL,
        movimiento_id uuid NOT NULL,
        variante_id uuid NOT NULL,
        lote_id uuid,
        unidad_id uuid NOT NULL,
        cantidad numeric(18,4) NOT NULL,
        factor numeric(18,6) NOT NULL,
        cantidad_base numeric(18,4) NOT NULL,
        costo_unitario numeric(18,4) NOT NULL,
        costo_total numeric(18,4) NOT NULL,
        tenant_id uuid NOT NULL,
        CONSTRAINT "PK_movimiento_detalles" PRIMARY KEY (id),
        CONSTRAINT "FK_movimiento_detalles_lotes_lote_id" FOREIGN KEY (lote_id) REFERENCES inventario.lotes (id) ON DELETE RESTRICT,
        CONSTRAINT "FK_movimiento_detalles_movimientos_movimiento_id" FOREIGN KEY (movimiento_id) REFERENCES inventario.movimientos (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE TABLE inventario.kardex (
        id uuid NOT NULL,
        secuencia bigint NOT NULL,
        fecha timestamp with time zone NOT NULL,
        almacen_id uuid NOT NULL,
        variante_id uuid NOT NULL,
        lote_id uuid,
        movimiento_id uuid NOT NULL,
        movimiento_detalle_id uuid NOT NULL,
        tipo_movimiento_codigo character varying(30) NOT NULL,
        cantidad numeric(18,4) NOT NULL,
        costo_unitario numeric(18,4) NOT NULL,
        saldo_cantidad numeric(18,4) NOT NULL,
        costo_promedio numeric(18,4) NOT NULL,
        saldo_valor numeric(18,4) NOT NULL,
        tenant_id uuid NOT NULL,
        CONSTRAINT "PK_kardex" PRIMARY KEY (id),
        CONSTRAINT "FK_kardex_almacenes_almacen_id" FOREIGN KEY (almacen_id) REFERENCES inventario.almacenes (id) ON DELETE RESTRICT,
        CONSTRAINT "FK_kardex_lotes_lote_id" FOREIGN KEY (lote_id) REFERENCES inventario.lotes (id) ON DELETE RESTRICT,
        CONSTRAINT "FK_kardex_movimiento_detalles_movimiento_detalle_id" FOREIGN KEY (movimiento_detalle_id) REFERENCES inventario.movimiento_detalles (id) ON DELETE RESTRICT,
        CONSTRAINT "FK_kardex_movimientos_movimiento_id" FOREIGN KEY (movimiento_id) REFERENCES inventario.movimientos (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE UNIQUE INDEX "IX_almacenes_tenant_id_codigo" ON inventario.almacenes (tenant_id, codigo) WHERE eliminado_en IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE UNIQUE INDEX "IX_consecutivos_tenant_id_clave" ON inventario.consecutivos (tenant_id, clave);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_existencias_almacen_id" ON inventario.existencias (almacen_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_existencias_lote_id" ON inventario.existencias (lote_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE UNIQUE INDEX "IX_existencias_tenant_id_almacen_id_variante_id_lote_id" ON inventario.existencias (tenant_id, almacen_id, variante_id, lote_id) NULLS NOT DISTINCT;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_existencias_tenant_id_variante_id" ON inventario.existencias (tenant_id, variante_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_kardex_almacen_id" ON inventario.kardex (almacen_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_kardex_lote_id" ON inventario.kardex (lote_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_kardex_movimiento_detalle_id" ON inventario.kardex (movimiento_detalle_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_kardex_movimiento_id" ON inventario.kardex (movimiento_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE UNIQUE INDEX "IX_kardex_tenant_id_almacen_id_variante_id_lote_id_secuencia" ON inventario.kardex (tenant_id, almacen_id, variante_id, lote_id, secuencia) NULLS NOT DISTINCT;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_kardex_tenant_id_variante_id_almacen_id_fecha_secuencia" ON inventario.kardex (tenant_id, variante_id, almacen_id, fecha, secuencia);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_lotes_tenant_id_fecha_vencimiento" ON inventario.lotes (tenant_id, fecha_vencimiento);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE UNIQUE INDEX "IX_lotes_tenant_id_variante_id_codigo_lote" ON inventario.lotes (tenant_id, variante_id, codigo_lote) WHERE eliminado_en IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_movimiento_detalles_lote_id" ON inventario.movimiento_detalles (lote_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_movimiento_detalles_movimiento_id" ON inventario.movimiento_detalles (movimiento_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_movimientos_almacen_destino_id" ON inventario.movimientos (almacen_destino_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_movimientos_almacen_origen_id" ON inventario.movimientos (almacen_origen_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_movimientos_tenant_id_fecha" ON inventario.movimientos (tenant_id, fecha);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE UNIQUE INDEX "IX_movimientos_tenant_id_numero" ON inventario.movimientos (tenant_id, numero);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_movimientos_tenant_id_origen_tipo_origen_id" ON inventario.movimientos (tenant_id, origen_tipo, origen_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE INDEX "IX_movimientos_tipo_movimiento_id" ON inventario.movimientos (tipo_movimiento_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    CREATE UNIQUE INDEX "IX_tipos_movimiento_tenant_id_codigo" ON inventario.tipos_movimiento (tenant_id, codigo) WHERE eliminado_en IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM inventario.__ef_migrations_history WHERE "MigrationId" = '20261111233524_InicialInventario') THEN
    INSERT INTO inventario.__ef_migrations_history ("MigrationId", "ProductVersion")
    VALUES ('20261111233524_InicialInventario', '10.0.14');
    END IF;
END $EF$;
COMMIT;

