using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Ventas.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class PedidosDeTienda : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "domicilio_gratis_sobre",
                schema: "ventas",
                table: "configuracion",
                type: "numeric(18,4)",
                precision: 18,
                scale: 4,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "tienda_whatsapp",
                schema: "ventas",
                table: "configuracion",
                type: "character varying(10)",
                maxLength: 10,
                nullable: true);

            // Los negocios que ya existen empiezan con la misma regla que los nuevos
            migrationBuilder.Sql("UPDATE ventas.configuracion SET domicilio_gratis_sobre = 80000;");

            migrationBuilder.CreateTable(
                name: "pedidos",
                schema: "ventas",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    numero = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    fecha = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    estado = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    clave_unica = table.Column<Guid>(type: "uuid", nullable: false),
                    cliente_nombre = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    celular = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    ciudad = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    direccion = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    complemento = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    barrio = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    observacion = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    forma_pago = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    autorizo_datos_en = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    subtotal = table.Column<decimal>(type: "numeric(18,4)", precision: 18, scale: 4, nullable: false),
                    domicilio = table.Column<decimal>(type: "numeric(18,4)", precision: 18, scale: 4, nullable: true),
                    venta_id = table.Column<Guid>(type: "uuid", nullable: true),
                    cobrado_en = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    motivo_cancelacion = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: true),
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    creado_en = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    creado_por = table.Column<Guid>(type: "uuid", nullable: true),
                    modificado_en = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    modificado_por = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_pedidos", x => x.id);
                    table.ForeignKey(
                        name: "FK_pedidos_ventas_venta_id",
                        column: x => x.venta_id,
                        principalSchema: "ventas",
                        principalTable: "ventas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "pedido_detalles",
                schema: "ventas",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    pedido_id = table.Column<Guid>(type: "uuid", nullable: false),
                    variante_id = table.Column<Guid>(type: "uuid", nullable: false),
                    sku = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    descripcion = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: false),
                    cantidad = table.Column<int>(type: "integer", nullable: false),
                    precio_unitario = table.Column<decimal>(type: "numeric(18,4)", precision: 18, scale: 4, nullable: false),
                    total = table.Column<decimal>(type: "numeric(18,4)", precision: 18, scale: 4, nullable: false),
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_pedido_detalles", x => x.id);
                    table.ForeignKey(
                        name: "FK_pedido_detalles_pedidos_pedido_id",
                        column: x => x.pedido_id,
                        principalSchema: "ventas",
                        principalTable: "pedidos",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_pedido_detalles_pedido_id",
                schema: "ventas",
                table: "pedido_detalles",
                column: "pedido_id");

            migrationBuilder.CreateIndex(
                name: "IX_pedidos_tenant_id_clave_unica",
                schema: "ventas",
                table: "pedidos",
                columns: new[] { "tenant_id", "clave_unica" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_pedidos_tenant_id_estado_fecha",
                schema: "ventas",
                table: "pedidos",
                columns: new[] { "tenant_id", "estado", "fecha" });

            migrationBuilder.CreateIndex(
                name: "IX_pedidos_tenant_id_numero",
                schema: "ventas",
                table: "pedidos",
                columns: new[] { "tenant_id", "numero" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_pedidos_venta_id",
                schema: "ventas",
                table: "pedidos",
                column: "venta_id",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "pedido_detalles",
                schema: "ventas");

            migrationBuilder.DropTable(
                name: "pedidos",
                schema: "ventas");

            migrationBuilder.DropColumn(
                name: "domicilio_gratis_sobre",
                schema: "ventas",
                table: "configuracion");

            migrationBuilder.DropColumn(
                name: "tienda_whatsapp",
                schema: "ventas",
                table: "configuracion");
        }
    }
}
