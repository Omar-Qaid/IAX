using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IAX.IXApi.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class CustBankAccountD365 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CustBankAccount",
                columns: table => new
                {
                    RECID = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    AccountId = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    CustAccount = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    AccountNum = table.Column<string>(type: "nvarchar(48)", maxLength: 48, nullable: false),
                    BankAccountType = table.Column<int>(type: "int", nullable: false),
                    BankIBAN = table.Column<string>(type: "nvarchar(48)", maxLength: 48, nullable: false),
                    SWIFTNo = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    BankGroupId = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    BankCodeType = table.Column<int>(type: "int", nullable: false),
                    BankContractAccount = table.Column<string>(type: "nvarchar(11)", maxLength: 11, nullable: false),
                    CurrencyCode = table.Column<string>(type: "nvarchar(3)", maxLength: 3, nullable: false),
                    CustPaymentTextCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    MsgToBank = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                    ContactPerson = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Phone = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    PhoneLocal = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    CellularPhone = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    TeleFax = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Email = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    URL = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                    RegistrationNum = table.Column<string>(type: "nvarchar(12)", maxLength: 12, nullable: false),
                    Location = table.Column<long>(type: "bigint", nullable: false),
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
                    table.PrimaryKey("PK_CustBankAccount", x => x.RECID);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CustBankAccount_DataAreaId_CustAccount_AccountId",
                table: "CustBankAccount",
                columns: new[] { "DataAreaId", "CustAccount", "AccountId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CustBankAccount");
        }
    }
}
