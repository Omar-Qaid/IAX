using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IAX.IXApi.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class CreditLimitManagementD365Fields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "CreditLimitCheck",
                table: "CustParameters",
                newName: "CreditMaxCheck");

            // Old values 2/3/4 were Balance / Balance + delivered / Balance + all; D365 numbers them 1/2/3.
            migrationBuilder.Sql("UPDATE CustParameters SET CreditMaxCheck = CreditMaxCheck - 1 WHERE CreditMaxCheck BETWEEN 2 AND 4");

            migrationBuilder.AddColumn<int>(
                name: "CreditError",
                table: "CustParameters",
                type: "int",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<int>(
                name: "CreditLimitCheckFreeInvoice",
                table: "CustParameters",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "CreditLimitCheckSales",
                table: "CustParameters",
                type: "int",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<int>(
                name: "CreditLineError",
                table: "CustParameters",
                type: "int",
                nullable: false,
                defaultValue: 1);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE CustParameters SET CreditMaxCheck = CreditMaxCheck + 1 WHERE CreditMaxCheck BETWEEN 1 AND 3");

            migrationBuilder.DropColumn(
                name: "CreditError",
                table: "CustParameters");

            migrationBuilder.DropColumn(
                name: "CreditLimitCheckFreeInvoice",
                table: "CustParameters");

            migrationBuilder.DropColumn(
                name: "CreditLimitCheckSales",
                table: "CustParameters");

            migrationBuilder.DropColumn(
                name: "CreditLineError",
                table: "CustParameters");

            migrationBuilder.RenameColumn(
                name: "CreditMaxCheck",
                table: "CustParameters",
                newName: "CreditLimitCheck");
        }
    }
}
