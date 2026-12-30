DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM pg_namespace WHERE nspname = 'catalogo') THEN
        CREATE SCHEMA catalogo;
    END IF;
END $EF$;
CREATE TABLE IF NOT EXISTS catalogo.__ef_migrations_history (
    "MigrationId" character varying(150) NOT NULL,
    "ProductVersion" character varying(32) NOT NULL,
    CONSTRAINT "PK___ef_migrations_history" PRIMARY KEY ("MigrationId")
);

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
        IF NOT EXISTS(SELECT 1 FROM pg_namespace WHERE nspname = 'catalogo') THEN
            CREATE SCHEMA catalogo;
        END IF;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE TABLE catalogo.categorias (
        id uuid NOT NULL,
        categoria_padre_id uuid,
        codigo character varying(30) NOT NULL,
        nombre character varying(150) NOT NULL,
        activo boolean NOT NULL,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        eliminado_en timestamp with time zone,
        CONSTRAINT "PK_categorias" PRIMARY KEY (id),
        CONSTRAINT "FK_categorias_categorias_categoria_padre_id" FOREIGN KEY (categoria_padre_id) REFERENCES catalogo.categorias (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE TABLE catalogo.marcas (
        id uuid NOT NULL,
        nombre character varying(100) NOT NULL,
        activo boolean NOT NULL,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        eliminado_en timestamp with time zone,
        CONSTRAINT "PK_marcas" PRIMARY KEY (id)
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE TABLE catalogo.unidades_medida (
        id uuid NOT NULL,
        codigo character varying(10) NOT NULL,
        nombre character varying(60) NOT NULL,
        permite_decimales boolean NOT NULL,
        activo boolean NOT NULL,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        eliminado_en timestamp with time zone,
        CONSTRAINT "PK_unidades_medida" PRIMARY KEY (id)
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE TABLE catalogo.productos (
        id uuid NOT NULL,
        nombre character varying(200) NOT NULL,
        descripcion character varying(2000),
        categoria_id uuid,
        marca_id uuid,
        unidad_base_id uuid NOT NULL,
        tipo character varying(20) NOT NULL,
        maneja_inventario boolean NOT NULL,
        maneja_lotes boolean NOT NULL,
        maneja_vencimiento boolean NOT NULL,
        maneja_seriales boolean NOT NULL,
        permite_stock_negativo boolean,
        impuesto_id uuid,
        atributos jsonb NOT NULL,
        activo boolean NOT NULL,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        eliminado_en timestamp with time zone,
        CONSTRAINT "PK_productos" PRIMARY KEY (id),
        CONSTRAINT "FK_productos_categorias_categoria_id" FOREIGN KEY (categoria_id) REFERENCES catalogo.categorias (id) ON DELETE RESTRICT,
        CONSTRAINT "FK_productos_marcas_marca_id" FOREIGN KEY (marca_id) REFERENCES catalogo.marcas (id) ON DELETE RESTRICT,
        CONSTRAINT "FK_productos_unidades_medida_unidad_base_id" FOREIGN KEY (unidad_base_id) REFERENCES catalogo.unidades_medida (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE TABLE catalogo.variantes (
        id uuid NOT NULL,
        producto_id uuid NOT NULL,
        sku character varying(60) NOT NULL,
        codigo_barras character varying(60),
        nombre character varying(200),
        atributos jsonb NOT NULL,
        es_default boolean NOT NULL,
        costo_estandar numeric(18,4) NOT NULL,
        precio_base numeric(18,4) NOT NULL,
        stock_minimo numeric(18,4) NOT NULL,
        stock_maximo numeric(18,4),
        activo boolean NOT NULL,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        eliminado_en timestamp with time zone,
        CONSTRAINT "PK_variantes" PRIMARY KEY (id),
        CONSTRAINT "FK_variantes_productos_producto_id" FOREIGN KEY (producto_id) REFERENCES catalogo.productos (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE TABLE catalogo.presentaciones (
        id uuid NOT NULL,
        variante_id uuid NOT NULL,
        unidad_id uuid NOT NULL,
        factor numeric(18,6) NOT NULL,
        codigo_barras character varying(60),
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        eliminado_en timestamp with time zone,
        CONSTRAINT "PK_presentaciones" PRIMARY KEY (id),
        CONSTRAINT "FK_presentaciones_unidades_medida_unidad_id" FOREIGN KEY (unidad_id) REFERENCES catalogo.unidades_medida (id) ON DELETE RESTRICT,
        CONSTRAINT "FK_presentaciones_variantes_variante_id" FOREIGN KEY (variante_id) REFERENCES catalogo.variantes (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE INDEX "IX_categorias_categoria_padre_id" ON catalogo.categorias (categoria_padre_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE UNIQUE INDEX "IX_categorias_tenant_id_codigo" ON catalogo.categorias (tenant_id, codigo) WHERE eliminado_en IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE UNIQUE INDEX "IX_marcas_tenant_id_nombre" ON catalogo.marcas (tenant_id, nombre) WHERE eliminado_en IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE INDEX "IX_presentaciones_unidad_id" ON catalogo.presentaciones (unidad_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE UNIQUE INDEX "IX_presentaciones_variante_id_unidad_id" ON catalogo.presentaciones (variante_id, unidad_id) WHERE eliminado_en IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE INDEX "IX_productos_atributos" ON catalogo.productos USING gin (atributos);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE INDEX "IX_productos_categoria_id" ON catalogo.productos (categoria_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE INDEX "IX_productos_marca_id" ON catalogo.productos (marca_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE INDEX "IX_productos_tenant_id_categoria_id" ON catalogo.productos (tenant_id, categoria_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE INDEX "IX_productos_tenant_id_nombre" ON catalogo.productos (tenant_id, nombre);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE INDEX "IX_productos_unidad_base_id" ON catalogo.productos (unidad_base_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE UNIQUE INDEX "IX_unidades_medida_tenant_id_codigo" ON catalogo.unidades_medida (tenant_id, codigo) WHERE eliminado_en IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE UNIQUE INDEX "IX_variantes_tenant_id_codigo_barras" ON catalogo.variantes (tenant_id, codigo_barras) WHERE eliminado_en IS NULL AND codigo_barras IS NOT NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE UNIQUE INDEX "IX_variantes_tenant_id_sku" ON catalogo.variantes (tenant_id, sku) WHERE eliminado_en IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    CREATE UNIQUE INDEX ux_variantes_default ON catalogo.variantes (producto_id) WHERE es_default AND eliminado_en IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261110040751_InicialCatalogo') THEN
    INSERT INTO catalogo.__ef_migrations_history ("MigrationId", "ProductVersion")
    VALUES ('20261110040751_InicialCatalogo', '10.0.14');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261112224022_CategoriaObsequios') THEN
    ALTER TABLE catalogo.categorias ADD es_para_obsequios boolean NOT NULL DEFAULT FALSE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261112224022_CategoriaObsequios') THEN
    INSERT INTO catalogo.__ef_migrations_history ("MigrationId", "ProductVersion")
    VALUES ('20261112224022_CategoriaObsequios', '10.0.14');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261230222838_ProductoEnTienda') THEN
    ALTER TABLE catalogo.productos ADD imagen character varying(200);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261230222838_ProductoEnTienda') THEN
    ALTER TABLE catalogo.productos ADD visible_en_tienda boolean NOT NULL DEFAULT FALSE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM catalogo.__ef_migrations_history WHERE "MigrationId" = '20261230222838_ProductoEnTienda') THEN
    INSERT INTO catalogo.__ef_migrations_history ("MigrationId", "ProductVersion")
    VALUES ('20261230222838_ProductoEnTienda', '10.0.14');
    END IF;
END $EF$;
COMMIT;

