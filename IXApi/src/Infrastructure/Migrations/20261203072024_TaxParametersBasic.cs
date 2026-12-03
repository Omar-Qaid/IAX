using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IAX.IXApi.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class TaxParametersBasic : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "TaxParameters",
                columns: table => new
                {
                    RECID = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Key = table.Column<int>(type: "int", nullable: false),
                    CheckIntersection = table.Column<int>(type: "int", nullable: false),
                    JournalInclTax = table.Column<int>(type: "int", nullable: false),
                    TaxCalculationDateType = table.Column<int>(type: "int", nullable: false),
                    CalculatePrinciple = table.Column<int>(type: "int", nullable: false),
                    ConditionalTax = table.Column<int>(type: "int", nullable: false),
                    TaxLessCashDisc = table.Column<int>(type: "int", nullable: false),
                    ReverseOnCashDisc = table.Column<int>(type: "int", nullable: false),
                    CashDiscOnInvoice = table.Column<int>(type: "int", nullable: false),
                    DelayTaxCalculation = table.Column<int>(type: "int", nullable: false),
                    TaxOnOverpayment = table.Column<int>(type: "int", nullable: false),
                    MandatoryTaxDirection = table.Column<int>(type: "int", nullable: false),
                    TaxObligationCompany = table.Column<int>(type: "int", nullable: false),
                    TaxCurConvPath = table.Column<int>(type: "int", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastModifiedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LastModifiedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    OwnerAccountId = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    RecVersion = table.Column<int>(type: "int", nullable: false),
                    DataAreaId = table.Column<string>(type: "nvarchar(4)", maxLength: 4, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TaxParameters", x => x.RECID);
                });

            migrationBuilder.CreateIndex(
                name: "IX_TaxParameters_DataAreaId_Key",
                table: "TaxParameters",
                columns: new[] { "DataAreaId", "Key" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "TaxParameters");
        }
    }
}
