using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IAX.IXApi.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class PerCompanyBusinessKeys : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ContactPerson_CustTable_CustAccount",
                table: "ContactPerson");

            migrationBuilder.DropForeignKey(
                name: "FK_CustLedgerAccounts_CustLedger_PostingProfile",
                table: "CustLedgerAccounts");

            migrationBuilder.DropForeignKey(
                name: "FK_DocuRef_DocuType_TYPEID",
                table: "DocuRef");

            migrationBuilder.DropForeignKey(
                name: "FK_InventTrans_InventTable_ItemId",
                table: "InventTrans");

            migrationBuilder.DropForeignKey(
                name: "FK_PaymSchedLine_PaymSched_Name",
                table: "PaymSchedLine");

            migrationBuilder.DropForeignKey(
                name: "FK_PriceDiscAdmTrans_CustTable_AccountRelation",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropForeignKey(
                name: "FK_PriceDiscAdmTrans_InventDim_InventDimId",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropForeignKey(
                name: "FK_PriceDiscAdmTrans_InventTable_ItemRelation",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropForeignKey(
                name: "FK_PriceDiscAdmTrans_PriceDiscAdmTable_JournalNum",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxAuthorityAddress_VendTable_AccountNum",
                table: "TaxAuthorityAddress");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxData_TaxTable_TaxCode",
                table: "TaxData");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxGroupData_TaxExemptCodeTable_TaxExemptCode",
                table: "TaxGroupData");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxGroupData_TaxGroupHeading_TaxGroup",
                table: "TaxGroupData");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxGroupData_TaxTable_TaxCode",
                table: "TaxGroupData");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxOnItem_TaxExemptCodeTable_TaxExemptCode",
                table: "TaxOnItem");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxOnItem_TaxItemGroupHeading_TaxItemGroup",
                table: "TaxOnItem");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxOnItem_TaxTable_TaxCode",
                table: "TaxOnItem");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxPeriodHead_TaxAuthorityAddress_TaxAuthority",
                table: "TaxPeriodHead");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxReportPeriod_TaxPeriodHead_TaxPeriod",
                table: "TaxReportPeriod");

            migrationBuilder.DropForeignKey(
                name: "FK_VendBankAccount_VendTable_VendAccount",
                table: "VendBankAccount");

            migrationBuilder.DropForeignKey(
                name: "FK_VendGroup_PaymTerm_PaymTermId",
                table: "VendGroup");

            migrationBuilder.DropForeignKey(
                name: "FK_VendTable_PaymTerm_PaymTermId",
                table: "VendTable");

            migrationBuilder.DropForeignKey(
                name: "FK_VendTable_VendGroup_VendGroup",
                table: "VendTable");

            migrationBuilder.DropForeignKey(
                name: "FK_VendTrans_VendTable_AccountNum",
                table: "VendTrans");

            migrationBuilder.DropIndex(
                name: "IX_VendTrans_AccountNum",
                table: "VendTrans");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_VendTable_AccountNum",
                table: "VendTable");

            migrationBuilder.DropIndex(
                name: "IX_VendTable_PaymTermId",
                table: "VendTable");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_VendGroup_VendGroupCode",
                table: "VendGroup");

            migrationBuilder.DropIndex(
                name: "IX_VendGroup_PaymTermId",
                table: "VendGroup");

            migrationBuilder.DropIndex(
                name: "IX_VendBankAccount_VendAccount",
                table: "VendBankAccount");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_TaxTable_TaxCode",
                table: "TaxTable");

            migrationBuilder.DropIndex(
                name: "IX_TaxReportPeriod_TaxPeriod",
                table: "TaxReportPeriod");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_TaxPeriodHead_TaxPeriod",
                table: "TaxPeriodHead");

            migrationBuilder.DropIndex(
                name: "IX_TaxPeriodHead_TaxAuthority",
                table: "TaxPeriodHead");

            migrationBuilder.DropIndex(
                name: "IX_TaxOnItem_TaxCode",
                table: "TaxOnItem");

            migrationBuilder.DropIndex(
                name: "IX_TaxOnItem_TaxExemptCode",
                table: "TaxOnItem");

            migrationBuilder.DropIndex(
                name: "IX_TaxOnItem_TaxItemGroup",
                table: "TaxOnItem");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_TaxItemGroupHeading_TaxItemGroup",
                table: "TaxItemGroupHeading");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_TaxGroupHeading_TaxGroup",
                table: "TaxGroupHeading");

            migrationBuilder.DropIndex(
                name: "IX_TaxGroupData_TaxCode",
                table: "TaxGroupData");

            migrationBuilder.DropIndex(
                name: "IX_TaxGroupData_TaxExemptCode",
                table: "TaxGroupData");

            migrationBuilder.DropIndex(
                name: "IX_TaxGroupData_TaxGroup",
                table: "TaxGroupData");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_TaxExemptCodeTable_ExemptCode",
                table: "TaxExemptCodeTable");

            migrationBuilder.DropIndex(
                name: "IX_TaxData_TaxCode",
                table: "TaxData");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_TaxAuthorityAddress_TaxAuthority",
                table: "TaxAuthorityAddress");

            migrationBuilder.DropIndex(
                name: "IX_TaxAuthorityAddress_AccountNum",
                table: "TaxAuthorityAddress");

            migrationBuilder.DropIndex(
                name: "IX_SysNumberSequences_NumberSequence",
                table: "SysNumberSequences");

            migrationBuilder.DropIndex(
                name: "IX_SalesTable_SalesId",
                table: "SalesTable");

            migrationBuilder.DropIndex(
                name: "IX_SalesPool_SalesPoolId",
                table: "SalesPool");

            migrationBuilder.DropIndex(
                name: "IX_PriceDiscAdmTrans_AccountRelation",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropIndex(
                name: "IX_PriceDiscAdmTrans_InventDimId",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropIndex(
                name: "IX_PriceDiscAdmTrans_ItemRelation",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropIndex(
                name: "IX_PriceDiscAdmTrans_JournalNum",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_PriceDiscAdmTable_JournalNum",
                table: "PriceDiscAdmTable");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_PaymTerm_PaymTermId",
                table: "PaymTerm");

            migrationBuilder.DropIndex(
                name: "IX_PaymSchedLine_Name",
                table: "PaymSchedLine");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_PaymSched_Name",
                table: "PaymSched");

            migrationBuilder.DropIndex(
                name: "IX_PaymSched_Name",
                table: "PaymSched");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_MarkupTable_MarkupCode",
                table: "MarkupTable");

            migrationBuilder.DropIndex(
                name: "IX_MarkupTable_MarkupCode",
                table: "MarkupTable");

            migrationBuilder.DropIndex(
                name: "IX_InventTrans_ItemId",
                table: "InventTrans");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_InventTable_ItemId",
                table: "InventTable");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_InventDim_InventDimId",
                table: "InventDim");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_DocuType_TYPEID",
                table: "DocuType");

            migrationBuilder.DropIndex(
                name: "IX_DocuRef_TYPEID",
                table: "DocuRef");

            migrationBuilder.DropIndex(
                name: "IX_DlvTerm_Code",
                table: "DlvTerm");

            migrationBuilder.DropIndex(
                name: "IX_DlvMode_Code",
                table: "DlvMode");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_CustTable_AccountNum",
                table: "CustTable");

            migrationBuilder.DropIndex(
                name: "IX_CustQuotationJour_QuotationId",
                table: "CustQuotationJour");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_CustLedger_PostingProfile",
                table: "CustLedger");

            migrationBuilder.DropIndex(
                name: "IX_CustLedger_PostingProfile",
                table: "CustLedger");

            migrationBuilder.DropIndex(
                name: "IX_ContactPerson_CustAccount",
                table: "ContactPerson");

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "VendTrans",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "VendTable",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "VendGroup",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "VendBankAccount",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxTable",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxReportPeriod",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxPeriodHead",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxOnItem",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxItemGroupHeading",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxGroupHeading",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxGroupData",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxExemptCodeTable",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxData",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxAuthorityAddress",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "PriceDiscAdmTrans",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                defaultValue: "dat",
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4,
                oldDefaultValue: "dat");

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "PriceDiscAdmTable",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                defaultValue: "dat",
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4,
                oldDefaultValue: "dat");

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "PaymTerm",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "PaymSchedLine",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "PaymSched",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "InventTrans",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "InventTable",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "InventDim",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4);

            migrationBuilder.AlterColumn<string>(
                name: "DATAAREAID",
                table: "DocuType",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(8)",
                oldMaxLength: 8);

            migrationBuilder.AlterColumn<string>(
                name: "DATAAREAID",
                table: "DocuRef",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(8)",
                oldMaxLength: 8);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "ContactPerson",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                defaultValue: "dat",
                oldClrType: typeof(string),
                oldType: "nvarchar(4)",
                oldMaxLength: 4,
                oldDefaultValue: "dat");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_VendTable_DataAreaId_AccountNum",
                table: "VendTable",
                columns: new[] { "DataAreaId", "AccountNum" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_VendGroup_DataAreaId_VendGroupCode",
                table: "VendGroup",
                columns: new[] { "DataAreaId", "VendGroupCode" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_TaxTable_DataAreaId_TaxCode",
                table: "TaxTable",
                columns: new[] { "DataAreaId", "TaxCode" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_TaxPeriodHead_DataAreaId_TaxPeriod",
                table: "TaxPeriodHead",
                columns: new[] { "DataAreaId", "TaxPeriod" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_TaxItemGroupHeading_DataAreaId_TaxItemGroup",
                table: "TaxItemGroupHeading",
                columns: new[] { "DataAreaId", "TaxItemGroup" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_TaxGroupHeading_DataAreaId_TaxGroup",
                table: "TaxGroupHeading",
                columns: new[] { "DataAreaId", "TaxGroup" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_TaxExemptCodeTable_DataAreaId_ExemptCode",
                table: "TaxExemptCodeTable",
                columns: new[] { "DataAreaId", "ExemptCode" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_TaxAuthorityAddress_DataAreaId_TaxAuthority",
                table: "TaxAuthorityAddress",
                columns: new[] { "DataAreaId", "TaxAuthority" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_PriceDiscAdmTable_DataAreaId_JournalNum",
                table: "PriceDiscAdmTable",
                columns: new[] { "DataAreaId", "JournalNum" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_PaymTerm_DataAreaId_PaymTermId",
                table: "PaymTerm",
                columns: new[] { "DataAreaId", "PaymTermId" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_PaymSched_DataAreaId_Name",
                table: "PaymSched",
                columns: new[] { "DataAreaId", "Name" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_MarkupTable_DataAreaId_MarkupCode",
                table: "MarkupTable",
                columns: new[] { "DataAreaId", "MarkupCode" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_InventTable_DataAreaId_ItemId",
                table: "InventTable",
                columns: new[] { "DataAreaId", "ItemId" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_InventDim_DataAreaId_InventDimId",
                table: "InventDim",
                columns: new[] { "DataAreaId", "InventDimId" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_DocuType_DATAAREAID_TYPEID",
                table: "DocuType",
                columns: new[] { "DATAAREAID", "TYPEID" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_CustTable_DataAreaId_AccountNum",
                table: "CustTable",
                columns: new[] { "DataAreaId", "AccountNum" });

            migrationBuilder.AddUniqueConstraint(
                name: "AK_CustLedger_DataAreaId_PostingProfile",
                table: "CustLedger",
                columns: new[] { "DataAreaId", "PostingProfile" });

            migrationBuilder.CreateIndex(
                name: "IX_VendTable_DataAreaId_PaymTermId",
                table: "VendTable",
                columns: new[] { "DataAreaId", "PaymTermId" });

            migrationBuilder.CreateIndex(
                name: "IX_VendTable_DataAreaId_VendGroup",
                table: "VendTable",
                columns: new[] { "DataAreaId", "VendGroup" });

            migrationBuilder.CreateIndex(
                name: "IX_VendGroup_DataAreaId_PaymTermId",
                table: "VendGroup",
                columns: new[] { "DataAreaId", "PaymTermId" });

            migrationBuilder.CreateIndex(
                name: "IX_TaxReportPeriod_DataAreaId_TaxPeriod",
                table: "TaxReportPeriod",
                columns: new[] { "DataAreaId", "TaxPeriod" });

            migrationBuilder.CreateIndex(
                name: "IX_TaxPeriodHead_DataAreaId_TaxAuthority",
                table: "TaxPeriodHead",
                columns: new[] { "DataAreaId", "TaxAuthority" });

            migrationBuilder.CreateIndex(
                name: "IX_TaxOnItem_DataAreaId_TaxCode",
                table: "TaxOnItem",
                columns: new[] { "DataAreaId", "TaxCode" });

            migrationBuilder.CreateIndex(
                name: "IX_TaxOnItem_DataAreaId_TaxExemptCode",
                table: "TaxOnItem",
                columns: new[] { "DataAreaId", "TaxExemptCode" });

            migrationBuilder.CreateIndex(
                name: "IX_TaxOnItem_DataAreaId_TaxItemGroup",
                table: "TaxOnItem",
                columns: new[] { "DataAreaId", "TaxItemGroup" });

            migrationBuilder.CreateIndex(
                name: "IX_TaxGroupData_DataAreaId_TaxCode",
                table: "TaxGroupData",
                columns: new[] { "DataAreaId", "TaxCode" });

            migrationBuilder.CreateIndex(
                name: "IX_TaxGroupData_DataAreaId_TaxExemptCode",
                table: "TaxGroupData",
                columns: new[] { "DataAreaId", "TaxExemptCode" });

            migrationBuilder.CreateIndex(
                name: "IX_TaxGroupData_DataAreaId_TaxGroup",
                table: "TaxGroupData",
                columns: new[] { "DataAreaId", "TaxGroup" });

            migrationBuilder.CreateIndex(
                name: "IX_TaxData_DataAreaId_TaxCode",
                table: "TaxData",
                columns: new[] { "DataAreaId", "TaxCode" });

            migrationBuilder.CreateIndex(
                name: "IX_TaxAuthorityAddress_DataAreaId_AccountNum",
                table: "TaxAuthorityAddress",
                columns: new[] { "DataAreaId", "AccountNum" });

            migrationBuilder.CreateIndex(
                name: "IX_SysNumberSequences_DataAreaId_NumberSequence",
                table: "SysNumberSequences",
                columns: new[] { "DataAreaId", "NumberSequence" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SalesTable_DataAreaId_SalesId",
                table: "SalesTable",
                columns: new[] { "DataAreaId", "SalesId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SalesPool_DataAreaId_SalesPoolId",
                table: "SalesPool",
                columns: new[] { "DataAreaId", "SalesPoolId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_PriceDiscAdmTrans_DataAreaId_AccountRelation",
                table: "PriceDiscAdmTrans",
                columns: new[] { "DataAreaId", "AccountRelation" });

            migrationBuilder.CreateIndex(
                name: "IX_PriceDiscAdmTrans_DataAreaId_InventDimId",
                table: "PriceDiscAdmTrans",
                columns: new[] { "DataAreaId", "InventDimId" });

            migrationBuilder.CreateIndex(
                name: "IX_PriceDiscAdmTrans_DataAreaId_ItemRelation",
                table: "PriceDiscAdmTrans",
                columns: new[] { "DataAreaId", "ItemRelation" });

            migrationBuilder.CreateIndex(
                name: "IX_PaymSchedLine_DataAreaId_Name",
                table: "PaymSchedLine",
                columns: new[] { "DataAreaId", "Name" });

            migrationBuilder.CreateIndex(
                name: "IX_PaymSched_DataAreaId_Name",
                table: "PaymSched",
                columns: new[] { "DataAreaId", "Name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_MarkupTable_DataAreaId_MarkupCode",
                table: "MarkupTable",
                columns: new[] { "DataAreaId", "MarkupCode" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_InventTrans_DataAreaId_ItemId",
                table: "InventTrans",
                columns: new[] { "DataAreaId", "ItemId" });

            migrationBuilder.CreateIndex(
                name: "IX_DocuRef_DATAAREAID_TYPEID",
                table: "DocuRef",
                columns: new[] { "DATAAREAID", "TYPEID" });

            migrationBuilder.CreateIndex(
                name: "IX_DlvTerm_DataAreaId_Code",
                table: "DlvTerm",
                columns: new[] { "DataAreaId", "Code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_DlvMode_DataAreaId_Code",
                table: "DlvMode",
                columns: new[] { "DataAreaId", "Code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CustQuotationJour_DataAreaId_QuotationId",
                table: "CustQuotationJour",
                columns: new[] { "DataAreaId", "QuotationId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CustLedgerAccounts_DataAreaId_PostingProfile",
                table: "CustLedgerAccounts",
                columns: new[] { "DataAreaId", "PostingProfile" });

            migrationBuilder.CreateIndex(
                name: "IX_CustLedger_DataAreaId_PostingProfile",
                table: "CustLedger",
                columns: new[] { "DataAreaId", "PostingProfile" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ContactPerson_DataAreaId_CustAccount",
                table: "ContactPerson",
                columns: new[] { "DataAreaId", "CustAccount" });

            migrationBuilder.AddForeignKey(
                name: "FK_ContactPerson_CustTable_DataAreaId_CustAccount",
                table: "ContactPerson",
                columns: new[] { "DataAreaId", "CustAccount" },
                principalTable: "CustTable",
                principalColumns: new[] { "DataAreaId", "AccountNum" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_CustLedgerAccounts_CustLedger_DataAreaId_PostingProfile",
                table: "CustLedgerAccounts",
                columns: new[] { "DataAreaId", "PostingProfile" },
                principalTable: "CustLedger",
                principalColumns: new[] { "DataAreaId", "PostingProfile" });

            migrationBuilder.AddForeignKey(
                name: "FK_DocuRef_DocuType_DATAAREAID_TYPEID",
                table: "DocuRef",
                columns: new[] { "DATAAREAID", "TYPEID" },
                principalTable: "DocuType",
                principalColumns: new[] { "DATAAREAID", "TYPEID" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_InventTrans_InventTable_DataAreaId_ItemId",
                table: "InventTrans",
                columns: new[] { "DataAreaId", "ItemId" },
                principalTable: "InventTable",
                principalColumns: new[] { "DataAreaId", "ItemId" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_PaymSchedLine_PaymSched_DataAreaId_Name",
                table: "PaymSchedLine",
                columns: new[] { "DataAreaId", "Name" },
                principalTable: "PaymSched",
                principalColumns: new[] { "DataAreaId", "Name" });

            migrationBuilder.AddForeignKey(
                name: "FK_PriceDiscAdmTrans_CustTable_DataAreaId_AccountRelation",
                table: "PriceDiscAdmTrans",
                columns: new[] { "DataAreaId", "AccountRelation" },
                principalTable: "CustTable",
                principalColumns: new[] { "DataAreaId", "AccountNum" });

            migrationBuilder.AddForeignKey(
                name: "FK_PriceDiscAdmTrans_InventDim_DataAreaId_InventDimId",
                table: "PriceDiscAdmTrans",
                columns: new[] { "DataAreaId", "InventDimId" },
                principalTable: "InventDim",
                principalColumns: new[] { "DataAreaId", "InventDimId" });

            migrationBuilder.AddForeignKey(
                name: "FK_PriceDiscAdmTrans_InventTable_DataAreaId_ItemRelation",
                table: "PriceDiscAdmTrans",
                columns: new[] { "DataAreaId", "ItemRelation" },
                principalTable: "InventTable",
                principalColumns: new[] { "DataAreaId", "ItemId" });

            migrationBuilder.AddForeignKey(
                name: "FK_PriceDiscAdmTrans_PriceDiscAdmTable_DataAreaId_JournalNum",
                table: "PriceDiscAdmTrans",
                columns: new[] { "DataAreaId", "JournalNum" },
                principalTable: "PriceDiscAdmTable",
                principalColumns: new[] { "DataAreaId", "JournalNum" });

            migrationBuilder.AddForeignKey(
                name: "FK_TaxAuthorityAddress_VendTable_DataAreaId_AccountNum",
                table: "TaxAuthorityAddress",
                columns: new[] { "DataAreaId", "AccountNum" },
                principalTable: "VendTable",
                principalColumns: new[] { "DataAreaId", "AccountNum" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxData_TaxTable_DataAreaId_TaxCode",
                table: "TaxData",
                columns: new[] { "DataAreaId", "TaxCode" },
                principalTable: "TaxTable",
                principalColumns: new[] { "DataAreaId", "TaxCode" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxGroupData_TaxExemptCodeTable_DataAreaId_TaxExemptCode",
                table: "TaxGroupData",
                columns: new[] { "DataAreaId", "TaxExemptCode" },
                principalTable: "TaxExemptCodeTable",
                principalColumns: new[] { "DataAreaId", "ExemptCode" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxGroupData_TaxGroupHeading_DataAreaId_TaxGroup",
                table: "TaxGroupData",
                columns: new[] { "DataAreaId", "TaxGroup" },
                principalTable: "TaxGroupHeading",
                principalColumns: new[] { "DataAreaId", "TaxGroup" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxGroupData_TaxTable_DataAreaId_TaxCode",
                table: "TaxGroupData",
                columns: new[] { "DataAreaId", "TaxCode" },
                principalTable: "TaxTable",
                principalColumns: new[] { "DataAreaId", "TaxCode" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxOnItem_TaxExemptCodeTable_DataAreaId_TaxExemptCode",
                table: "TaxOnItem",
                columns: new[] { "DataAreaId", "TaxExemptCode" },
                principalTable: "TaxExemptCodeTable",
                principalColumns: new[] { "DataAreaId", "ExemptCode" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxOnItem_TaxItemGroupHeading_DataAreaId_TaxItemGroup",
                table: "TaxOnItem",
                columns: new[] { "DataAreaId", "TaxItemGroup" },
                principalTable: "TaxItemGroupHeading",
                principalColumns: new[] { "DataAreaId", "TaxItemGroup" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxOnItem_TaxTable_DataAreaId_TaxCode",
                table: "TaxOnItem",
                columns: new[] { "DataAreaId", "TaxCode" },
                principalTable: "TaxTable",
                principalColumns: new[] { "DataAreaId", "TaxCode" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxPeriodHead_TaxAuthorityAddress_DataAreaId_TaxAuthority",
                table: "TaxPeriodHead",
                columns: new[] { "DataAreaId", "TaxAuthority" },
                principalTable: "TaxAuthorityAddress",
                principalColumns: new[] { "DataAreaId", "TaxAuthority" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxReportPeriod_TaxPeriodHead_DataAreaId_TaxPeriod",
                table: "TaxReportPeriod",
                columns: new[] { "DataAreaId", "TaxPeriod" },
                principalTable: "TaxPeriodHead",
                principalColumns: new[] { "DataAreaId", "TaxPeriod" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_VendBankAccount_VendTable_DataAreaId_VendAccount",
                table: "VendBankAccount",
                columns: new[] { "DataAreaId", "VendAccount" },
                principalTable: "VendTable",
                principalColumns: new[] { "DataAreaId", "AccountNum" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_VendGroup_PaymTerm_DataAreaId_PaymTermId",
                table: "VendGroup",
                columns: new[] { "DataAreaId", "PaymTermId" },
                principalTable: "PaymTerm",
                principalColumns: new[] { "DataAreaId", "PaymTermId" });

            migrationBuilder.AddForeignKey(
                name: "FK_VendTable_PaymTerm_DataAreaId_PaymTermId",
                table: "VendTable",
                columns: new[] { "DataAreaId", "PaymTermId" },
                principalTable: "PaymTerm",
                principalColumns: new[] { "DataAreaId", "PaymTermId" });

            migrationBuilder.AddForeignKey(
                name: "FK_VendTable_VendGroup_DataAreaId_VendGroup",
                table: "VendTable",
                columns: new[] { "DataAreaId", "VendGroup" },
                principalTable: "VendGroup",
                principalColumns: new[] { "DataAreaId", "VendGroupCode" });

            migrationBuilder.AddForeignKey(
                name: "FK_VendTrans_VendTable_DataAreaId_AccountNum",
                table: "VendTrans",
                columns: new[] { "DataAreaId", "AccountNum" },
                principalTable: "VendTable",
                principalColumns: new[] { "DataAreaId", "AccountNum" },
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ContactPerson_CustTable_DataAreaId_CustAccount",
                table: "ContactPerson");

            migrationBuilder.DropForeignKey(
                name: "FK_CustLedgerAccounts_CustLedger_DataAreaId_PostingProfile",
                table: "CustLedgerAccounts");

            migrationBuilder.DropForeignKey(
                name: "FK_DocuRef_DocuType_DATAAREAID_TYPEID",
                table: "DocuRef");

            migrationBuilder.DropForeignKey(
                name: "FK_InventTrans_InventTable_DataAreaId_ItemId",
                table: "InventTrans");

            migrationBuilder.DropForeignKey(
                name: "FK_PaymSchedLine_PaymSched_DataAreaId_Name",
                table: "PaymSchedLine");

            migrationBuilder.DropForeignKey(
                name: "FK_PriceDiscAdmTrans_CustTable_DataAreaId_AccountRelation",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropForeignKey(
                name: "FK_PriceDiscAdmTrans_InventDim_DataAreaId_InventDimId",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropForeignKey(
                name: "FK_PriceDiscAdmTrans_InventTable_DataAreaId_ItemRelation",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropForeignKey(
                name: "FK_PriceDiscAdmTrans_PriceDiscAdmTable_DataAreaId_JournalNum",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxAuthorityAddress_VendTable_DataAreaId_AccountNum",
                table: "TaxAuthorityAddress");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxData_TaxTable_DataAreaId_TaxCode",
                table: "TaxData");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxGroupData_TaxExemptCodeTable_DataAreaId_TaxExemptCode",
                table: "TaxGroupData");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxGroupData_TaxGroupHeading_DataAreaId_TaxGroup",
                table: "TaxGroupData");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxGroupData_TaxTable_DataAreaId_TaxCode",
                table: "TaxGroupData");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxOnItem_TaxExemptCodeTable_DataAreaId_TaxExemptCode",
                table: "TaxOnItem");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxOnItem_TaxItemGroupHeading_DataAreaId_TaxItemGroup",
                table: "TaxOnItem");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxOnItem_TaxTable_DataAreaId_TaxCode",
                table: "TaxOnItem");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxPeriodHead_TaxAuthorityAddress_DataAreaId_TaxAuthority",
                table: "TaxPeriodHead");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxReportPeriod_TaxPeriodHead_DataAreaId_TaxPeriod",
                table: "TaxReportPeriod");

            migrationBuilder.DropForeignKey(
                name: "FK_VendBankAccount_VendTable_DataAreaId_VendAccount",
                table: "VendBankAccount");

            migrationBuilder.DropForeignKey(
                name: "FK_VendGroup_PaymTerm_DataAreaId_PaymTermId",
                table: "VendGroup");

            migrationBuilder.DropForeignKey(
                name: "FK_VendTable_PaymTerm_DataAreaId_PaymTermId",
                table: "VendTable");

            migrationBuilder.DropForeignKey(
                name: "FK_VendTable_VendGroup_DataAreaId_VendGroup",
                table: "VendTable");

            migrationBuilder.DropForeignKey(
                name: "FK_VendTrans_VendTable_DataAreaId_AccountNum",
                table: "VendTrans");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_VendTable_DataAreaId_AccountNum",
                table: "VendTable");

            migrationBuilder.DropIndex(
                name: "IX_VendTable_DataAreaId_PaymTermId",
                table: "VendTable");

            migrationBuilder.DropIndex(
                name: "IX_VendTable_DataAreaId_VendGroup",
                table: "VendTable");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_VendGroup_DataAreaId_VendGroupCode",
                table: "VendGroup");

            migrationBuilder.DropIndex(
                name: "IX_VendGroup_DataAreaId_PaymTermId",
                table: "VendGroup");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_TaxTable_DataAreaId_TaxCode",
                table: "TaxTable");

            migrationBuilder.DropIndex(
                name: "IX_TaxReportPeriod_DataAreaId_TaxPeriod",
                table: "TaxReportPeriod");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_TaxPeriodHead_DataAreaId_TaxPeriod",
                table: "TaxPeriodHead");

            migrationBuilder.DropIndex(
                name: "IX_TaxPeriodHead_DataAreaId_TaxAuthority",
                table: "TaxPeriodHead");

            migrationBuilder.DropIndex(
                name: "IX_TaxOnItem_DataAreaId_TaxCode",
                table: "TaxOnItem");

            migrationBuilder.DropIndex(
                name: "IX_TaxOnItem_DataAreaId_TaxExemptCode",
                table: "TaxOnItem");

            migrationBuilder.DropIndex(
                name: "IX_TaxOnItem_DataAreaId_TaxItemGroup",
                table: "TaxOnItem");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_TaxItemGroupHeading_DataAreaId_TaxItemGroup",
                table: "TaxItemGroupHeading");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_TaxGroupHeading_DataAreaId_TaxGroup",
                table: "TaxGroupHeading");

            migrationBuilder.DropIndex(
                name: "IX_TaxGroupData_DataAreaId_TaxCode",
                table: "TaxGroupData");

            migrationBuilder.DropIndex(
                name: "IX_TaxGroupData_DataAreaId_TaxExemptCode",
                table: "TaxGroupData");

            migrationBuilder.DropIndex(
                name: "IX_TaxGroupData_DataAreaId_TaxGroup",
                table: "TaxGroupData");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_TaxExemptCodeTable_DataAreaId_ExemptCode",
                table: "TaxExemptCodeTable");

            migrationBuilder.DropIndex(
                name: "IX_TaxData_DataAreaId_TaxCode",
                table: "TaxData");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_TaxAuthorityAddress_DataAreaId_TaxAuthority",
                table: "TaxAuthorityAddress");

            migrationBuilder.DropIndex(
                name: "IX_TaxAuthorityAddress_DataAreaId_AccountNum",
                table: "TaxAuthorityAddress");

            migrationBuilder.DropIndex(
                name: "IX_SysNumberSequences_DataAreaId_NumberSequence",
                table: "SysNumberSequences");

            migrationBuilder.DropIndex(
                name: "IX_SalesTable_DataAreaId_SalesId",
                table: "SalesTable");

            migrationBuilder.DropIndex(
                name: "IX_SalesPool_DataAreaId_SalesPoolId",
                table: "SalesPool");

            migrationBuilder.DropIndex(
                name: "IX_PriceDiscAdmTrans_DataAreaId_AccountRelation",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropIndex(
                name: "IX_PriceDiscAdmTrans_DataAreaId_InventDimId",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropIndex(
                name: "IX_PriceDiscAdmTrans_DataAreaId_ItemRelation",
                table: "PriceDiscAdmTrans");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_PriceDiscAdmTable_DataAreaId_JournalNum",
                table: "PriceDiscAdmTable");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_PaymTerm_DataAreaId_PaymTermId",
                table: "PaymTerm");

            migrationBuilder.DropIndex(
                name: "IX_PaymSchedLine_DataAreaId_Name",
                table: "PaymSchedLine");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_PaymSched_DataAreaId_Name",
                table: "PaymSched");

            migrationBuilder.DropIndex(
                name: "IX_PaymSched_DataAreaId_Name",
                table: "PaymSched");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_MarkupTable_DataAreaId_MarkupCode",
                table: "MarkupTable");

            migrationBuilder.DropIndex(
                name: "IX_MarkupTable_DataAreaId_MarkupCode",
                table: "MarkupTable");

            migrationBuilder.DropIndex(
                name: "IX_InventTrans_DataAreaId_ItemId",
                table: "InventTrans");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_InventTable_DataAreaId_ItemId",
                table: "InventTable");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_InventDim_DataAreaId_InventDimId",
                table: "InventDim");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_DocuType_DATAAREAID_TYPEID",
                table: "DocuType");

            migrationBuilder.DropIndex(
                name: "IX_DocuRef_DATAAREAID_TYPEID",
                table: "DocuRef");

            migrationBuilder.DropIndex(
                name: "IX_DlvTerm_DataAreaId_Code",
                table: "DlvTerm");

            migrationBuilder.DropIndex(
                name: "IX_DlvMode_DataAreaId_Code",
                table: "DlvMode");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_CustTable_DataAreaId_AccountNum",
                table: "CustTable");

            migrationBuilder.DropIndex(
                name: "IX_CustQuotationJour_DataAreaId_QuotationId",
                table: "CustQuotationJour");

            migrationBuilder.DropIndex(
                name: "IX_CustLedgerAccounts_DataAreaId_PostingProfile",
                table: "CustLedgerAccounts");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_CustLedger_DataAreaId_PostingProfile",
                table: "CustLedger");

            migrationBuilder.DropIndex(
                name: "IX_CustLedger_DataAreaId_PostingProfile",
                table: "CustLedger");

            migrationBuilder.DropIndex(
                name: "IX_ContactPerson_DataAreaId_CustAccount",
                table: "ContactPerson");

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "VendTrans",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "VendTable",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "VendGroup",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "VendBankAccount",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxTable",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxReportPeriod",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxPeriodHead",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxOnItem",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxItemGroupHeading",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxGroupHeading",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxGroupData",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxExemptCodeTable",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxData",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "TaxAuthorityAddress",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "PriceDiscAdmTrans",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                defaultValue: "dat",
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10,
                oldDefaultValue: "dat");

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "PriceDiscAdmTable",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                defaultValue: "dat",
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10,
                oldDefaultValue: "dat");

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "PaymTerm",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "PaymSchedLine",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "PaymSched",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "InventTrans",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "InventTable",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "InventDim",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DATAAREAID",
                table: "DocuType",
                type: "nvarchar(8)",
                maxLength: 8,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DATAAREAID",
                table: "DocuRef",
                type: "nvarchar(8)",
                maxLength: 8,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.AlterColumn<string>(
                name: "DataAreaId",
                table: "ContactPerson",
                type: "nvarchar(4)",
                maxLength: 4,
                nullable: false,
                defaultValue: "dat",
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10,
                oldDefaultValue: "dat");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_VendTable_AccountNum",
                table: "VendTable",
                column: "AccountNum");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_VendGroup_VendGroupCode",
                table: "VendGroup",
                column: "VendGroupCode");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_TaxTable_TaxCode",
                table: "TaxTable",
                column: "TaxCode");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_TaxPeriodHead_TaxPeriod",
                table: "TaxPeriodHead",
                column: "TaxPeriod");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_TaxItemGroupHeading_TaxItemGroup",
                table: "TaxItemGroupHeading",
                column: "TaxItemGroup");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_TaxGroupHeading_TaxGroup",
                table: "TaxGroupHeading",
                column: "TaxGroup");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_TaxExemptCodeTable_ExemptCode",
                table: "TaxExemptCodeTable",
                column: "ExemptCode");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_TaxAuthorityAddress_TaxAuthority",
                table: "TaxAuthorityAddress",
                column: "TaxAuthority");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_PriceDiscAdmTable_JournalNum",
                table: "PriceDiscAdmTable",
                column: "JournalNum");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_PaymTerm_PaymTermId",
                table: "PaymTerm",
                column: "PaymTermId");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_PaymSched_Name",
                table: "PaymSched",
                column: "Name");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_MarkupTable_MarkupCode",
                table: "MarkupTable",
                column: "MarkupCode");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_InventTable_ItemId",
                table: "InventTable",
                column: "ItemId");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_InventDim_InventDimId",
                table: "InventDim",
                column: "InventDimId");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_DocuType_TYPEID",
                table: "DocuType",
                column: "TYPEID");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_CustTable_AccountNum",
                table: "CustTable",
                column: "AccountNum");

            migrationBuilder.AddUniqueConstraint(
                name: "AK_CustLedger_PostingProfile",
                table: "CustLedger",
                column: "PostingProfile");

            migrationBuilder.CreateIndex(
                name: "IX_VendTrans_AccountNum",
                table: "VendTrans",
                column: "AccountNum");

            migrationBuilder.CreateIndex(
                name: "IX_VendTable_PaymTermId",
                table: "VendTable",
                column: "PaymTermId");

            migrationBuilder.CreateIndex(
                name: "IX_VendGroup_PaymTermId",
                table: "VendGroup",
                column: "PaymTermId");

            migrationBuilder.CreateIndex(
                name: "IX_VendBankAccount_VendAccount",
                table: "VendBankAccount",
                column: "VendAccount");

            migrationBuilder.CreateIndex(
                name: "IX_TaxReportPeriod_TaxPeriod",
                table: "TaxReportPeriod",
                column: "TaxPeriod");

            migrationBuilder.CreateIndex(
                name: "IX_TaxPeriodHead_TaxAuthority",
                table: "TaxPeriodHead",
                column: "TaxAuthority");

            migrationBuilder.CreateIndex(
                name: "IX_TaxOnItem_TaxCode",
                table: "TaxOnItem",
                column: "TaxCode");

            migrationBuilder.CreateIndex(
                name: "IX_TaxOnItem_TaxExemptCode",
                table: "TaxOnItem",
                column: "TaxExemptCode");

            migrationBuilder.CreateIndex(
                name: "IX_TaxOnItem_TaxItemGroup",
                table: "TaxOnItem",
                column: "TaxItemGroup");

            migrationBuilder.CreateIndex(
                name: "IX_TaxGroupData_TaxCode",
                table: "TaxGroupData",
                column: "TaxCode");

            migrationBuilder.CreateIndex(
                name: "IX_TaxGroupData_TaxExemptCode",
                table: "TaxGroupData",
                column: "TaxExemptCode");

            migrationBuilder.CreateIndex(
                name: "IX_TaxGroupData_TaxGroup",
                table: "TaxGroupData",
                column: "TaxGroup");

            migrationBuilder.CreateIndex(
                name: "IX_TaxData_TaxCode",
                table: "TaxData",
                column: "TaxCode");

            migrationBuilder.CreateIndex(
                name: "IX_TaxAuthorityAddress_AccountNum",
                table: "TaxAuthorityAddress",
                column: "AccountNum");

            migrationBuilder.CreateIndex(
                name: "IX_SysNumberSequences_NumberSequence",
                table: "SysNumberSequences",
                column: "NumberSequence",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SalesTable_SalesId",
                table: "SalesTable",
                column: "SalesId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SalesPool_SalesPoolId",
                table: "SalesPool",
                column: "SalesPoolId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_PriceDiscAdmTrans_AccountRelation",
                table: "PriceDiscAdmTrans",
                column: "AccountRelation");

            migrationBuilder.CreateIndex(
                name: "IX_PriceDiscAdmTrans_InventDimId",
                table: "PriceDiscAdmTrans",
                column: "InventDimId");

            migrationBuilder.CreateIndex(
                name: "IX_PriceDiscAdmTrans_ItemRelation",
                table: "PriceDiscAdmTrans",
                column: "ItemRelation");

            migrationBuilder.CreateIndex(
                name: "IX_PriceDiscAdmTrans_JournalNum",
                table: "PriceDiscAdmTrans",
                column: "JournalNum");

            migrationBuilder.CreateIndex(
                name: "IX_PaymSchedLine_Name",
                table: "PaymSchedLine",
                column: "Name");

            migrationBuilder.CreateIndex(
                name: "IX_PaymSched_Name",
                table: "PaymSched",
                column: "Name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_MarkupTable_MarkupCode",
                table: "MarkupTable",
                column: "MarkupCode",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_InventTrans_ItemId",
                table: "InventTrans",
                column: "ItemId");

            migrationBuilder.CreateIndex(
                name: "IX_DocuRef_TYPEID",
                table: "DocuRef",
                column: "TYPEID");

            migrationBuilder.CreateIndex(
                name: "IX_DlvTerm_Code",
                table: "DlvTerm",
                column: "Code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_DlvMode_Code",
                table: "DlvMode",
                column: "Code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CustQuotationJour_QuotationId",
                table: "CustQuotationJour",
                column: "QuotationId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CustLedger_PostingProfile",
                table: "CustLedger",
                column: "PostingProfile",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ContactPerson_CustAccount",
                table: "ContactPerson",
                column: "CustAccount");

            migrationBuilder.AddForeignKey(
                name: "FK_ContactPerson_CustTable_CustAccount",
                table: "ContactPerson",
                column: "CustAccount",
                principalTable: "CustTable",
                principalColumn: "AccountNum",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_CustLedgerAccounts_CustLedger_PostingProfile",
                table: "CustLedgerAccounts",
                column: "PostingProfile",
                principalTable: "CustLedger",
                principalColumn: "PostingProfile");

            migrationBuilder.AddForeignKey(
                name: "FK_DocuRef_DocuType_TYPEID",
                table: "DocuRef",
                column: "TYPEID",
                principalTable: "DocuType",
                principalColumn: "TYPEID",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_InventTrans_InventTable_ItemId",
                table: "InventTrans",
                column: "ItemId",
                principalTable: "InventTable",
                principalColumn: "ItemId",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_PaymSchedLine_PaymSched_Name",
                table: "PaymSchedLine",
                column: "Name",
                principalTable: "PaymSched",
                principalColumn: "Name");

            migrationBuilder.AddForeignKey(
                name: "FK_PriceDiscAdmTrans_CustTable_AccountRelation",
                table: "PriceDiscAdmTrans",
                column: "AccountRelation",
                principalTable: "CustTable",
                principalColumn: "AccountNum");

            migrationBuilder.AddForeignKey(
                name: "FK_PriceDiscAdmTrans_InventDim_InventDimId",
                table: "PriceDiscAdmTrans",
                column: "InventDimId",
                principalTable: "InventDim",
                principalColumn: "InventDimId");

            migrationBuilder.AddForeignKey(
                name: "FK_PriceDiscAdmTrans_InventTable_ItemRelation",
                table: "PriceDiscAdmTrans",
                column: "ItemRelation",
                principalTable: "InventTable",
                principalColumn: "ItemId");

            migrationBuilder.AddForeignKey(
                name: "FK_PriceDiscAdmTrans_PriceDiscAdmTable_JournalNum",
                table: "PriceDiscAdmTrans",
                column: "JournalNum",
                principalTable: "PriceDiscAdmTable",
                principalColumn: "JournalNum");

            migrationBuilder.AddForeignKey(
                name: "FK_TaxAuthorityAddress_VendTable_AccountNum",
                table: "TaxAuthorityAddress",
                column: "AccountNum",
                principalTable: "VendTable",
                principalColumn: "AccountNum",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxData_TaxTable_TaxCode",
                table: "TaxData",
                column: "TaxCode",
                principalTable: "TaxTable",
                principalColumn: "TaxCode",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxGroupData_TaxExemptCodeTable_TaxExemptCode",
                table: "TaxGroupData",
                column: "TaxExemptCode",
                principalTable: "TaxExemptCodeTable",
                principalColumn: "ExemptCode",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxGroupData_TaxGroupHeading_TaxGroup",
                table: "TaxGroupData",
                column: "TaxGroup",
                principalTable: "TaxGroupHeading",
                principalColumn: "TaxGroup",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxGroupData_TaxTable_TaxCode",
                table: "TaxGroupData",
                column: "TaxCode",
                principalTable: "TaxTable",
                principalColumn: "TaxCode",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxOnItem_TaxExemptCodeTable_TaxExemptCode",
                table: "TaxOnItem",
                column: "TaxExemptCode",
                principalTable: "TaxExemptCodeTable",
                principalColumn: "ExemptCode",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxOnItem_TaxItemGroupHeading_TaxItemGroup",
                table: "TaxOnItem",
                column: "TaxItemGroup",
                principalTable: "TaxItemGroupHeading",
                principalColumn: "TaxItemGroup",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxOnItem_TaxTable_TaxCode",
                table: "TaxOnItem",
                column: "TaxCode",
                principalTable: "TaxTable",
                principalColumn: "TaxCode",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxPeriodHead_TaxAuthorityAddress_TaxAuthority",
                table: "TaxPeriodHead",
                column: "TaxAuthority",
                principalTable: "TaxAuthorityAddress",
                principalColumn: "TaxAuthority",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxReportPeriod_TaxPeriodHead_TaxPeriod",
                table: "TaxReportPeriod",
                column: "TaxPeriod",
                principalTable: "TaxPeriodHead",
                principalColumn: "TaxPeriod",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_VendBankAccount_VendTable_VendAccount",
                table: "VendBankAccount",
                column: "VendAccount",
                principalTable: "VendTable",
                principalColumn: "AccountNum",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_VendGroup_PaymTerm_PaymTermId",
                table: "VendGroup",
                column: "PaymTermId",
                principalTable: "PaymTerm",
                principalColumn: "PaymTermId");

            migrationBuilder.AddForeignKey(
                name: "FK_VendTable_PaymTerm_PaymTermId",
                table: "VendTable",
                column: "PaymTermId",
                principalTable: "PaymTerm",
                principalColumn: "PaymTermId");

            migrationBuilder.AddForeignKey(
                name: "FK_VendTable_VendGroup_VendGroup",
                table: "VendTable",
                column: "VendGroup",
                principalTable: "VendGroup",
                principalColumn: "VendGroupCode");

            migrationBuilder.AddForeignKey(
                name: "FK_VendTrans_VendTable_AccountNum",
                table: "VendTrans",
                column: "AccountNum",
                principalTable: "VendTable",
                principalColumn: "AccountNum",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
