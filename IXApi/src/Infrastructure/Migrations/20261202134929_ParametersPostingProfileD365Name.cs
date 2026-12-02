using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IAX.IXApi.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class ParametersPostingProfileD365Name : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "VendPostingProfile",
                table: "VendParameters",
                newName: "PostingProfile");

            migrationBuilder.RenameColumn(
                name: "CustPostingProfile",
                table: "CustParameters",
                newName: "PostingProfile");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "PostingProfile",
                table: "VendParameters",
                newName: "VendPostingProfile");

            migrationBuilder.RenameColumn(
                name: "PostingProfile",
                table: "CustParameters",
                newName: "CustPostingProfile");
        }
    }
}
