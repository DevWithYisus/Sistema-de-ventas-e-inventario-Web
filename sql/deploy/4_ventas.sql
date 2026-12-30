DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM pg_namespace WHERE nspname = 'ventas') THEN
        CREATE SCHEMA ventas;
    END IF;
END $EF$;
CREATE TABLE IF NOT EXISTS ventas.__ef_migrations_history (
    "MigrationId" character varying(150) NOT NULL,
    "ProductVersion" character varying(32) NOT NULL,
    CONSTRAINT "PK___ef_migrations_history" PRIMARY KEY ("MigrationId")
);

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112025657_InicialVentas') THEN
        IF NOT EXISTS(SELECT 1 FROM pg_namespace WHERE nspname = 'ventas') THEN
            CREATE SCHEMA ventas;
        END IF;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112025657_InicialVentas') THEN
    CREATE TABLE ventas.consecutivos (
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
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112025657_InicialVentas') THEN
    CREATE TABLE ventas.ventas (
        id uuid NOT NULL,
        numero character varying(30) NOT NULL,
        fecha timestamp with time zone NOT NULL,
        almacen_id uuid NOT NULL,
        cliente_nombre character varying(150),
        cliente_documento character varying(30),
        observacion character varying(500),
        estado character varying(15) NOT NULL,
        subtotal numeric(18,4) NOT NULL,
        descuento_total numeric(18,4) NOT NULL,
        impuesto_total numeric(18,4) NOT NULL,
        total numeric(18,4) NOT NULL,
        movimiento_inventario_id uuid,
        anulada_en timestamp with time zone,
        motivo_anulacion character varying(250),
        movimiento_anulacion_id uuid,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        CONSTRAINT "PK_ventas" PRIMARY KEY (id)
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112025657_InicialVentas') THEN
    CREATE TABLE ventas.pagos (
        id uuid NOT NULL,
        venta_id uuid NOT NULL,
        metodo character varying(20) NOT NULL,
        monto numeric(18,4) NOT NULL,
        referencia character varying(100),
        tenant_id uuid NOT NULL,
        CONSTRAINT "PK_pagos" PRIMARY KEY (id),
        CONSTRAINT "FK_pagos_ventas_venta_id" FOREIGN KEY (venta_id) REFERENCES ventas.ventas (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112025657_InicialVentas') THEN
    CREATE TABLE ventas.venta_detalles (
        id uuid NOT NULL,
        venta_id uuid NOT NULL,
        variante_id uuid NOT NULL,
        sku character varying(60) NOT NULL,
        descripcion character varying(400) NOT NULL,
        cantidad numeric(18,4) NOT NULL,
        precio_unitario numeric(18,4) NOT NULL,
        descuento_porcentaje numeric(7,4) NOT NULL,
        impuesto_porcentaje numeric(7,4) NOT NULL,
        subtotal numeric(18,4) NOT NULL,
        descuento numeric(18,4) NOT NULL,
        impuesto numeric(18,4) NOT NULL,
        total numeric(18,4) NOT NULL,
        costo_unitario numeric(18,4) NOT NULL,
        afecta_inventario boolean NOT NULL,
        tenant_id uuid NOT NULL,
        CONSTRAINT "PK_venta_detalles" PRIMARY KEY (id),
        CONSTRAINT "FK_venta_detalles_ventas_venta_id" FOREIGN KEY (venta_id) REFERENCES ventas.ventas (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112025657_InicialVentas') THEN
    CREATE UNIQUE INDEX "IX_consecutivos_tenant_id_clave" ON ventas.consecutivos (tenant_id, clave);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112025657_InicialVentas') THEN
    CREATE INDEX "IX_pagos_venta_id" ON ventas.pagos (venta_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112025657_InicialVentas') THEN
    CREATE INDEX "IX_venta_detalles_tenant_id_variante_id" ON ventas.venta_detalles (tenant_id, variante_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112025657_InicialVentas') THEN
    CREATE INDEX "IX_venta_detalles_venta_id" ON ventas.venta_detalles (venta_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112025657_InicialVentas') THEN
    CREATE INDEX "IX_ventas_tenant_id_estado_fecha" ON ventas.ventas (tenant_id, estado, fecha);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112025657_InicialVentas') THEN
    CREATE INDEX "IX_ventas_tenant_id_fecha" ON ventas.ventas (tenant_id, fecha);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112025657_InicialVentas') THEN
    CREATE UNIQUE INDEX "IX_ventas_tenant_id_numero" ON ventas.ventas (tenant_id, numero);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112025657_InicialVentas') THEN
    INSERT INTO ventas.__ef_migrations_history ("MigrationId", "ProductVersion")
    VALUES ('20261112025657_InicialVentas', '10.0.14');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    ALTER TABLE ventas.ventas ADD cliente_id uuid;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    ALTER TABLE ventas.ventas ADD puntos_ganados integer NOT NULL DEFAULT 0;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    ALTER TABLE ventas.ventas ADD puntos_redimidos integer NOT NULL DEFAULT 0;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    ALTER TABLE ventas.venta_detalles ADD es_obsequio boolean NOT NULL DEFAULT FALSE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    ALTER TABLE ventas.pagos ADD recibido numeric(18,4);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    CREATE TABLE ventas.clientes (
        id uuid NOT NULL,
        nombre character varying(150) NOT NULL,
        documento character varying(30),
        telefono character varying(30),
        direccion character varying(200),
        complemento_direccion character varying(200),
        email character varying(256),
        notas character varying(500),
        es_general boolean NOT NULL,
        activo boolean NOT NULL,
        cupo_credito numeric(18,4) NOT NULL,
        saldo_deuda numeric(18,4) NOT NULL,
        saldo_puntos integer NOT NULL,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        eliminado_en timestamp with time zone,
        CONSTRAINT "PK_clientes" PRIMARY KEY (id)
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    CREATE TABLE ventas.configuracion (
        id uuid NOT NULL,
        puntos_activo boolean NOT NULL,
        monto_base_puntos numeric(18,4) NOT NULL,
        puntos_por_monto_base integer NOT NULL,
        valor_punto numeric(18,4) NOT NULL,
        nombre_comercial character varying(150) NOT NULL,
        nit character varying(30),
        direccion character varying(200),
        telefono character varying(30),
        mensaje_pie character varying(250),
        ancho_tirilla_mm integer NOT NULL,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        CONSTRAINT "PK_configuracion" PRIMARY KEY (id)
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    CREATE TABLE ventas.abonos (
        id uuid NOT NULL,
        numero character varying(30) NOT NULL,
        cliente_id uuid NOT NULL,
        fecha timestamp with time zone NOT NULL,
        monto numeric(18,4) NOT NULL,
        metodo character varying(20) NOT NULL,
        referencia character varying(100),
        observacion character varying(250),
        puntos_ganados integer NOT NULL,
        estado character varying(15) NOT NULL,
        anulado_en timestamp with time zone,
        motivo_anulacion character varying(250),
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        CONSTRAINT "PK_abonos" PRIMARY KEY (id),
        CONSTRAINT "FK_abonos_clientes_cliente_id" FOREIGN KEY (cliente_id) REFERENCES ventas.clientes (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    CREATE TABLE ventas.movimientos_cliente (
        id uuid NOT NULL,
        cliente_id uuid NOT NULL,
        fecha timestamp with time zone NOT NULL,
        tipo character varying(20) NOT NULL,
        documento character varying(30) NOT NULL,
        venta_id uuid,
        abono_id uuid,
        deuda numeric(18,4) NOT NULL,
        puntos integer NOT NULL,
        saldo_deuda numeric(18,4) NOT NULL,
        saldo_puntos integer NOT NULL,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        CONSTRAINT "PK_movimientos_cliente" PRIMARY KEY (id),
        CONSTRAINT "FK_movimientos_cliente_clientes_cliente_id" FOREIGN KEY (cliente_id) REFERENCES ventas.clientes (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    CREATE INDEX "IX_ventas_cliente_id" ON ventas.ventas (cliente_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    CREATE INDEX "IX_ventas_tenant_id_cliente_id_fecha" ON ventas.ventas (tenant_id, cliente_id, fecha);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    CREATE INDEX "IX_abonos_cliente_id_fecha" ON ventas.abonos (cliente_id, fecha);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    CREATE UNIQUE INDEX "IX_abonos_tenant_id_numero" ON ventas.abonos (tenant_id, numero);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    CREATE UNIQUE INDEX "IX_clientes_tenant_id_documento" ON ventas.clientes (tenant_id, documento) WHERE eliminado_en IS NULL AND documento IS NOT NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    CREATE INDEX "IX_clientes_tenant_id_nombre" ON ventas.clientes (tenant_id, nombre);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    CREATE UNIQUE INDEX ux_clientes_general ON ventas.clientes (tenant_id) WHERE es_general AND eliminado_en IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    CREATE UNIQUE INDEX "IX_configuracion_tenant_id" ON ventas.configuracion (tenant_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    CREATE INDEX "IX_movimientos_cliente_cliente_id_fecha" ON ventas.movimientos_cliente (cliente_id, fecha);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    ALTER TABLE ventas.ventas ADD CONSTRAINT "FK_ventas_clientes_cliente_id" FOREIGN KEY (cliente_id) REFERENCES ventas.clientes (id) ON DELETE RESTRICT;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112224037_ClientesCreditoPuntos') THEN
    INSERT INTO ventas.__ef_migrations_history ("MigrationId", "ProductVersion")
    VALUES ('20261112224037_ClientesCreditoPuntos', '10.0.14');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    ALTER TABLE ventas.ventas ADD sesion_caja_id uuid;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    ALTER TABLE ventas.ventas ADD vendedor_nombre character varying(150);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    ALTER TABLE ventas.abonos ADD registrado_por_nombre character varying(150);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    ALTER TABLE ventas.abonos ADD sesion_caja_id uuid;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE TABLE ventas.categorias_gasto (
        id uuid NOT NULL,
        nombre character varying(80) NOT NULL,
        activo boolean NOT NULL,
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        eliminado_en timestamp with time zone,
        CONSTRAINT "PK_categorias_gasto" PRIMARY KEY (id)
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE TABLE ventas.sesiones_caja (
        id uuid NOT NULL,
        numero character varying(30) NOT NULL,
        estado character varying(15) NOT NULL,
        abierta_en timestamp with time zone NOT NULL,
        abierta_por_nombre character varying(150),
        monto_inicial numeric(18,4) NOT NULL,
        observacion_apertura character varying(250),
        cerrada_en timestamp with time zone,
        cerrada_por uuid,
        cerrada_por_nombre character varying(150),
        efectivo_esperado numeric(18,4),
        efectivo_contado numeric(18,4),
        diferencia numeric(18,4),
        observacion_cierre character varying(250),
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        CONSTRAINT "PK_sesiones_caja" PRIMARY KEY (id)
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE TABLE ventas.gastos (
        id uuid NOT NULL,
        numero character varying(30) NOT NULL,
        fecha date NOT NULL,
        categoria_id uuid NOT NULL,
        descripcion character varying(250) NOT NULL,
        monto numeric(18,4) NOT NULL,
        metodo character varying(20) NOT NULL,
        referencia character varying(100),
        proveedor character varying(150),
        sesion_caja_id uuid,
        registrado_por_nombre character varying(150),
        estado character varying(15) NOT NULL,
        anulado_en timestamp with time zone,
        motivo_anulacion character varying(250),
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        CONSTRAINT "PK_gastos" PRIMARY KEY (id),
        CONSTRAINT "FK_gastos_categorias_gasto_categoria_id" FOREIGN KEY (categoria_id) REFERENCES ventas.categorias_gasto (id) ON DELETE RESTRICT,
        CONSTRAINT "FK_gastos_sesiones_caja_sesion_caja_id" FOREIGN KEY (sesion_caja_id) REFERENCES ventas.sesiones_caja (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE TABLE ventas.movimientos_caja (
        id uuid NOT NULL,
        sesion_caja_id uuid NOT NULL,
        fecha timestamp with time zone NOT NULL,
        tipo character varying(20) NOT NULL,
        monto numeric(18,4) NOT NULL,
        documento character varying(30),
        documento_id uuid,
        descripcion character varying(250),
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        CONSTRAINT "PK_movimientos_caja" PRIMARY KEY (id),
        CONSTRAINT "FK_movimientos_caja_sesiones_caja_sesion_caja_id" FOREIGN KEY (sesion_caja_id) REFERENCES ventas.sesiones_caja (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE INDEX "IX_ventas_sesion_caja_id" ON ventas.ventas (sesion_caja_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE INDEX "IX_abonos_sesion_caja_id" ON ventas.abonos (sesion_caja_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE UNIQUE INDEX "IX_categorias_gasto_tenant_id_nombre" ON ventas.categorias_gasto (tenant_id, nombre) WHERE eliminado_en IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE INDEX "IX_gastos_categoria_id" ON ventas.gastos (categoria_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE INDEX "IX_gastos_sesion_caja_id" ON ventas.gastos (sesion_caja_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE INDEX "IX_gastos_tenant_id_fecha" ON ventas.gastos (tenant_id, fecha);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE UNIQUE INDEX "IX_gastos_tenant_id_numero" ON ventas.gastos (tenant_id, numero);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE INDEX "IX_movimientos_caja_sesion_caja_id_fecha" ON ventas.movimientos_caja (sesion_caja_id, fecha);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE INDEX "IX_sesiones_caja_tenant_id_abierta_en" ON ventas.sesiones_caja (tenant_id, abierta_en);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE UNIQUE INDEX "IX_sesiones_caja_tenant_id_numero" ON ventas.sesiones_caja (tenant_id, numero);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    CREATE UNIQUE INDEX ux_sesiones_caja_abierta ON ventas.sesiones_caja (tenant_id) WHERE estado = 'Abierta';
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    ALTER TABLE ventas.abonos ADD CONSTRAINT "FK_abonos_sesiones_caja_sesion_caja_id" FOREIGN KEY (sesion_caja_id) REFERENCES ventas.sesiones_caja (id) ON DELETE RESTRICT;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    ALTER TABLE ventas.ventas ADD CONSTRAINT "FK_ventas_sesiones_caja_sesion_caja_id" FOREIGN KEY (sesion_caja_id) REFERENCES ventas.sesiones_caja (id) ON DELETE RESTRICT;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261112233205_CajaYGastos') THEN
    INSERT INTO ventas.__ef_migrations_history ("MigrationId", "ProductVersion")
    VALUES ('20261112233205_CajaYGastos', '10.0.14');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230225009_PedidosDeTienda') THEN
    ALTER TABLE ventas.configuracion ADD domicilio_gratis_sobre numeric(18,4);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230225009_PedidosDeTienda') THEN
    ALTER TABLE ventas.configuracion ADD tienda_whatsapp character varying(10);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230225009_PedidosDeTienda') THEN
    UPDATE ventas.configuracion SET domicilio_gratis_sobre = 80000;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230225009_PedidosDeTienda') THEN
    CREATE TABLE ventas.pedidos (
        id uuid NOT NULL,
        numero character varying(30) NOT NULL,
        fecha timestamp with time zone NOT NULL,
        estado character varying(15) NOT NULL,
        clave_unica uuid NOT NULL,
        cliente_nombre character varying(150) NOT NULL,
        celular character varying(10) NOT NULL,
        ciudad character varying(60) NOT NULL,
        direccion character varying(200) NOT NULL,
        complemento character varying(200),
        barrio character varying(100) NOT NULL,
        observacion character varying(500),
        forma_pago character varying(20) NOT NULL,
        autorizo_datos_en timestamp with time zone NOT NULL,
        subtotal numeric(18,4) NOT NULL,
        domicilio numeric(18,4),
        venta_id uuid,
        cobrado_en timestamp with time zone,
        motivo_cancelacion character varying(250),
        tenant_id uuid NOT NULL,
        creado_en timestamp with time zone NOT NULL,
        creado_por uuid,
        modificado_en timestamp with time zone,
        modificado_por uuid,
        CONSTRAINT "PK_pedidos" PRIMARY KEY (id),
        CONSTRAINT "FK_pedidos_ventas_venta_id" FOREIGN KEY (venta_id) REFERENCES ventas.ventas (id) ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230225009_PedidosDeTienda') THEN
    CREATE TABLE ventas.pedido_detalles (
        id uuid NOT NULL,
        pedido_id uuid NOT NULL,
        variante_id uuid NOT NULL,
        sku character varying(60) NOT NULL,
        descripcion character varying(400) NOT NULL,
        cantidad integer NOT NULL,
        precio_unitario numeric(18,4) NOT NULL,
        total numeric(18,4) NOT NULL,
        tenant_id uuid NOT NULL,
        CONSTRAINT "PK_pedido_detalles" PRIMARY KEY (id),
        CONSTRAINT "FK_pedido_detalles_pedidos_pedido_id" FOREIGN KEY (pedido_id) REFERENCES ventas.pedidos (id) ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230225009_PedidosDeTienda') THEN
    CREATE INDEX "IX_pedido_detalles_pedido_id" ON ventas.pedido_detalles (pedido_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230225009_PedidosDeTienda') THEN
    CREATE UNIQUE INDEX "IX_pedidos_tenant_id_clave_unica" ON ventas.pedidos (tenant_id, clave_unica);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230225009_PedidosDeTienda') THEN
    CREATE INDEX "IX_pedidos_tenant_id_estado_fecha" ON ventas.pedidos (tenant_id, estado, fecha);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230225009_PedidosDeTienda') THEN
    CREATE UNIQUE INDEX "IX_pedidos_tenant_id_numero" ON ventas.pedidos (tenant_id, numero);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230225009_PedidosDeTienda') THEN
    CREATE UNIQUE INDEX "IX_pedidos_venta_id" ON ventas.pedidos (venta_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230225009_PedidosDeTienda') THEN
    INSERT INTO ventas.__ef_migrations_history ("MigrationId", "ProductVersion")
    VALUES ('20261230225009_PedidosDeTienda', '10.0.14');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230230335_ClientePorCelular') THEN
    ALTER TABLE ventas.pedidos ADD cliente_id uuid;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230230335_ClientePorCelular') THEN
    UPDATE ventas.clientes
    SET telefono = right(regexp_replace(telefono, '[^0-9]', '', 'g'), 10)
    WHERE regexp_replace(telefono, '[^0-9]', '', 'g') ~ '^(57)?3[0-9]{9}$';
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230230335_ClientePorCelular') THEN
    CREATE INDEX "IX_pedidos_cliente_id" ON ventas.pedidos (cliente_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230230335_ClientePorCelular') THEN
    CREATE INDEX "IX_clientes_tenant_id_telefono" ON ventas.clientes (tenant_id, telefono);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230230335_ClientePorCelular') THEN
    ALTER TABLE ventas.pedidos ADD CONSTRAINT "FK_pedidos_clientes_cliente_id" FOREIGN KEY (cliente_id) REFERENCES ventas.clientes (id) ON DELETE RESTRICT;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM ventas.__ef_migrations_history WHERE "MigrationId" = '20261230230335_ClientePorCelular') THEN
    INSERT INTO ventas.__ef_migrations_history ("MigrationId", "ProductVersion")
    VALUES ('20261230230335_ClientePorCelular', '10.0.14');
    END IF;
END $EF$;
COMMIT;

