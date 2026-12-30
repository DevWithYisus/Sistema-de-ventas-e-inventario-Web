using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Catalogo.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ProductoEnTienda : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "imagen",
                schema: "catalogo",
                table: "productos",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "visible_en_tienda",
                schema: "catalogo",
                table: "productos",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "imagen",
                schema: "catalogo",
                table: "productos");

            migrationBuilder.DropColumn(
                name: "visible_en_tienda",
                schema: "catalogo",
                table: "productos");
        }
    }
}
