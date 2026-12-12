using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IAX.IXApi.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class LedgerExchAdjHistory : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "LedgerExchAdj",
                columns: table => new
                {
                    RECID = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ProcessDateTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    FromDate = table.Column<DateTime>(type: "date", nullable: false),
                    ToDate = table.Column<DateTime>(type: "date", nullable: false),
                    DateOfRate = table.Column<DateTime>(type: "date", nullable: false),
                    MainAccounts = table.Column<int>(type: "int", nullable: false),
                    Currencies = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    ExcludeReportingCurrency = table.Column<int>(type: "int", nullable: false),
                    PostingLayer = table.Column<int>(type: "int", nullable: false),
                    Voucher = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    Reversed = table.Column<int>(type: "int", nullable: false),
                    ReversalVoucher = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    Reviewed = table.Column<int>(type: "int", nullable: false),
                    Notes = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastModifiedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LastModifiedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    OwnerAccountId = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    RecVersion = table.Column<int>(type: "int", nullable: false),
                    DataAreaId = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LedgerExchAdj", x => x.RECID);
                });

            migrationBuilder.CreateIndex(
                name: "IX_LedgerExchAdj_DataAreaId_ProcessDateTime",
                table: "LedgerExchAdj",
                columns: new[] { "DataAreaId", "ProcessDateTime" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "LedgerExchAdj");
        }
    }
}
