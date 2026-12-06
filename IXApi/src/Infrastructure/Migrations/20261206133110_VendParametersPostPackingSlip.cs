using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IAX.IXApi.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class VendParametersPostPackingSlip : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "PostPackingSlip",
                table: "VendParameters",
                type: "int",
                nullable: false,
                defaultValue: 1); // Yes keeps receipt accruals posting as before this column existed.
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PostPackingSlip",
                table: "VendParameters");
        }
    }
}
