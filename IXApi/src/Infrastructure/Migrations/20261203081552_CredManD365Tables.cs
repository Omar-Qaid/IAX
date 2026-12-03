using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IAX.IXApi.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class CredManD365Tables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CredManBlockReason",
                columns: table => new
                {
                    RECID = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Active = table.Column<int>(type: "int", nullable: false),
                    Reason = table.Column<int>(type: "int", nullable: false),
                    CredManTable = table.Column<long>(type: "bigint", nullable: false),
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
                    table.PrimaryKey("PK_CredManBlockReason", x => x.RECID);
                });

            migrationBuilder.CreateTable(
                name: "CredManCreditLimitAdjTable",
                columns: table => new
                {
                    RECID = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Description = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    JournalId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Posted = table.Column<int>(type: "int", nullable: false),
                    PostedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false),
                    AdjustmentType = table.Column<int>(type: "int", nullable: false),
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
                    table.PrimaryKey("PK_CredManCreditLimitAdjTable", x => x.RECID);
                });

            migrationBuilder.CreateTable(
                name: "CredManCreditLimitAdjTrans",
                columns: table => new
                {
                    RECID = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CreditLimitId = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    CreditMax = table.Column<decimal>(type: "decimal(32,6)", precision: 18, scale: 4, nullable: false),
                    CreditMaxNew = table.Column<decimal>(type: "decimal(32,6)", precision: 18, scale: 4, nullable: false),
                    CustAccount = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    ExpiryDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    FromDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    JournalId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    LineNum = table.Column<decimal>(type: "decimal(32,16)", precision: 18, scale: 4, nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false),
                    CreditLimitAdvanced = table.Column<long>(type: "bigint", nullable: false),
                    CustCreditMaxAltNew = table.Column<decimal>(type: "decimal(32,6)", precision: 18, scale: 4, nullable: false),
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
                    table.PrimaryKey("PK_CredManCreditLimitAdjTrans", x => x.RECID);
                });

            migrationBuilder.CreateTable(
                name: "CredManGroup",
                columns: table => new
                {
                    RECID = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    GroupId = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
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
                    table.PrimaryKey("PK_CredManGroup", x => x.RECID);
                });

            migrationBuilder.CreateTable(
                name: "CredManParameters",
                columns: table => new
                {
                    RECID = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    AllowBlankCreditLimitExpiryDate = table.Column<int>(type: "int", nullable: false),
                    AllowConfirmation = table.Column<int>(type: "int", nullable: false),
                    AllowEditSalesOrder = table.Column<int>(type: "int", nullable: false),
                    AutoPost = table.Column<int>(type: "int", nullable: false),
                    AvgCreditLimitPercentMonths = table.Column<int>(type: "int", nullable: false),
                    AvgExposurePercentMonths = table.Column<int>(type: "int", nullable: false),
                    BlockingCalcBase = table.Column<int>(type: "int", nullable: false),
                    CheckAtPickingList = table.Column<int>(type: "int", nullable: false),
                    CheckCashDiscIncrease = table.Column<int>(type: "int", nullable: false),
                    CheckPaymTermIncrease = table.Column<int>(type: "int", nullable: false),
                    CODPaymTerm = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    CreditLimitExchRateType = table.Column<long>(type: "bigint", nullable: false),
                    CrossCompanyCreditCheck = table.Column<int>(type: "int", nullable: false),
                    DaySalesOutstanding1 = table.Column<int>(type: "int", nullable: false),
                    DaySalesOutstanding2 = table.Column<int>(type: "int", nullable: false),
                    DeleteBlockedLoadLines = table.Column<int>(type: "int", nullable: false),
                    ExcludeAccountLessThan = table.Column<decimal>(type: "decimal(32,6)", precision: 18, scale: 4, nullable: false),
                    ExcludeCreditBalance = table.Column<int>(type: "int", nullable: false),
                    ExcludeOverdueLessThan = table.Column<decimal>(type: "decimal(32,6)", precision: 18, scale: 4, nullable: false),
                    ExcludeSalesOrderLessThan = table.Column<decimal>(type: "decimal(32,6)", precision: 18, scale: 4, nullable: false),
                    MarginCategoryHierarchyId = table.Column<long>(type: "bigint", nullable: false),
                    PeriodFrom = table.Column<DateTime>(type: "datetime2", nullable: false),
                    PeriodId = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    PeriodTo = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ReleaseReasonCancel = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    ReleaseReasonOrderModified = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    ReleaseReasonReady = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    SkipCreditCheck = table.Column<int>(type: "int", nullable: false),
                    TargetAgeing = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    TargetDateTransactionDueDate = table.Column<int>(type: "int", nullable: false),
                    Key = table.Column<int>(type: "int", nullable: false),
                    AvgBalOneMonth = table.Column<int>(type: "int", nullable: false),
                    AvgBalTwoMonths = table.Column<int>(type: "int", nullable: false),
                    CreditLimitAllowManualEditing = table.Column<int>(type: "int", nullable: false),
                    CredManBypassInventoryReservations = table.Column<int>(type: "int", nullable: false),
                    SkipCreditCheckWhenCancelingPackingSlip = table.Column<int>(type: "int", nullable: false),
                    CheckCreditLimitWithPostLoadValidation = table.Column<int>(type: "int", nullable: false),
                    RestrictViewToOriginatingCompany = table.Column<int>(type: "int", nullable: false),
                    SkipCreditCheckWhenReducingPackingSlip = table.Column<int>(type: "int", nullable: false),
                    PreventQtyPickAndReleaseToWhs = table.Column<int>(type: "int", nullable: false),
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
                    table.PrimaryKey("PK_CredManParameters", x => x.RECID);
                });

            migrationBuilder.CreateTable(
                name: "CredManReasonTable",
                columns: table => new
                {
                    RECID = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Type = table.Column<int>(type: "int", nullable: false),
                    ReasonId = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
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
                    table.PrimaryKey("PK_CredManReasonTable", x => x.RECID);
                });

            migrationBuilder.CreateTable(
                name: "CredManStatusCheckSetup",
                columns: table => new
                {
                    RECID = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    DocumentStatus = table.Column<int>(type: "int", nullable: false),
                    HoldType = table.Column<int>(type: "int", nullable: false),
                    Proforma = table.Column<int>(type: "int", nullable: false),
                    GraceDays = table.Column<int>(type: "int", nullable: false),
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
                    table.PrimaryKey("PK_CredManStatusCheckSetup", x => x.RECID);
                });

            migrationBuilder.CreateTable(
                name: "CredManTable",
                columns: table => new
                {
                    RECID = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Active = table.Column<int>(type: "int", nullable: false),
                    AmountChanged = table.Column<int>(type: "int", nullable: false),
                    Company = table.Column<string>(type: "nvarchar(4)", maxLength: 4, nullable: false),
                    CustAccount = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    DeliveryDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    DocumentStatus = table.Column<int>(type: "int", nullable: false),
                    FreightZone = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    HoldType = table.Column<int>(type: "int", nullable: false),
                    Notes = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Rejected = table.Column<int>(type: "int", nullable: false),
                    ReleasedBy = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    ReleasedDateTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ReleasedDateTimeTzId = table.Column<int>(type: "int", nullable: false),
                    ReleaseReasonId = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    ReviewDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    SalesCreatedDateTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    SalesCreatedDateTimeTzId = table.Column<int>(type: "int", nullable: false),
                    SalesId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    SalesPoolId = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    SalesTotal = table.Column<decimal>(type: "decimal(32,6)", precision: 18, scale: 4, nullable: false),
                    TableRefId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    WHSLoadId = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    WHSLoadIdDataArea = table.Column<string>(type: "nvarchar(4)", maxLength: 4, nullable: false),
                    WorkerSalesResponsible = table.Column<long>(type: "bigint", nullable: false),
                    WorkerSalesTaker = table.Column<long>(type: "bigint", nullable: false),
                    CredManGroupId = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    CredManId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    CredManReason = table.Column<int>(type: "int", nullable: false),
                    SalesDeadLine = table.Column<DateTime>(type: "datetime2", nullable: false),
                    BlockedReason = table.Column<long>(type: "bigint", nullable: false),
                    SalesParmId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    PaymentTerm = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false),
                    Proforma = table.Column<int>(type: "int", nullable: false),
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
                    table.PrimaryKey("PK_CredManTable", x => x.RECID);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CredManBlockReason");

            migrationBuilder.DropTable(
                name: "CredManCreditLimitAdjTable");

            migrationBuilder.DropTable(
                name: "CredManCreditLimitAdjTrans");

            migrationBuilder.DropTable(
                name: "CredManGroup");

            migrationBuilder.DropTable(
                name: "CredManParameters");

            migrationBuilder.DropTable(
                name: "CredManReasonTable");

            migrationBuilder.DropTable(
                name: "CredManStatusCheckSetup");

            migrationBuilder.DropTable(
                name: "CredManTable");
        }
    }
}
