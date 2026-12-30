using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Ventas.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ClientePorCelular : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "cliente_id",
                schema: "ventas",
                table: "pedidos",
                type: "uuid",
                nullable: true);

            // Celulares antiguos sin espacios ni +57, igual que Celular.Normalizar. Los que no son
            // un celular (fijos, incompletos) se dejan como están: se corrigen al editar el cliente.
            migrationBuilder.Sql(
                """
                UPDATE ventas.clientes
                SET telefono = right(regexp_replace(telefono, '[^0-9]', '', 'g'), 10)
                WHERE regexp_replace(telefono, '[^0-9]', '', 'g') ~ '^(57)?3[0-9]{9}$';
                """);

            migrationBuilder.CreateIndex(
                name: "IX_pedidos_cliente_id",
                schema: "ventas",
                table: "pedidos",
                column: "cliente_id");

            migrationBuilder.CreateIndex(
                name: "IX_clientes_tenant_id_telefono",
                schema: "ventas",
                table: "clientes",
                columns: new[] { "tenant_id", "telefono" });

            migrationBuilder.AddForeignKey(
                name: "FK_pedidos_clientes_cliente_id",
                schema: "ventas",
                table: "pedidos",
                column: "cliente_id",
                principalSchema: "ventas",
                principalTable: "clientes",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_pedidos_clientes_cliente_id",
                schema: "ventas",
                table: "pedidos");

            migrationBuilder.DropIndex(
                name: "IX_pedidos_cliente_id",
                schema: "ventas",
                table: "pedidos");

            migrationBuilder.DropIndex(
                name: "IX_clientes_tenant_id_telefono",
                schema: "ventas",
                table: "clientes");

            migrationBuilder.DropColumn(
                name: "cliente_id",
                schema: "ventas",
                table: "pedidos");
        }
    }
}
