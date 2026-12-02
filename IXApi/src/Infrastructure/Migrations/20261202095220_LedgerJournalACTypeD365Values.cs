using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IAX.IXApi.Infrastructure.Migrations
{
    /// <summary>
    /// LedgerJournalACType now uses the D365 F&amp;O platform values (AOT: Bank = 6). Stored values move
    /// from the earlier sequential numbering: FixedAssets 4→5, Bank 5→6, FixedAssets_RU 6→12,
    /// Employee_RU 7→13, RDeferrals 8→14, RCash 9→15. Ledger, Cust, Vend and Project are unchanged.
    /// One CASE per column, so no value is converted twice.
    /// </summary>
    public partial class LedgerJournalACTypeD365Values : Migration
    {
        private static readonly (string Table, string Column)[] Columns =
        [
            ("CustPaymModeTable", "AccountType"),
            ("VendPaymModeTable", "AccountType"),
            ("CustQuotationTrans", "AccountType"),
            ("CustQuotationTrans", "OffsetAccountType"),
            ("SalesQuotationLine", "AccountType"),
            ("SalesQuotationLine", "OffsetAccountType"),
            ("LedgerJournalName", "OffsetAccountType"),
            ("LedgerJournalTable", "OffsetAccountType"),
            ("LedgerJournalTrans", "AccountType"),
            ("LedgerJournalTrans", "OffsetAccountType"),
            ("VendTable", "OffsetAccountType")
        ];

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            foreach (var (table, column) in Columns)
                migrationBuilder.Sql(
                    $"UPDATE [{table}] SET [{column}] = CASE [{column}] " +
                    "WHEN 4 THEN 5 WHEN 5 THEN 6 WHEN 6 THEN 12 WHEN 7 THEN 13 WHEN 8 THEN 14 WHEN 9 THEN 15 " +
                    $"ELSE [{column}] END WHERE [{column}] BETWEEN 4 AND 9;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            foreach (var (table, column) in Columns)
                migrationBuilder.Sql(
                    $"UPDATE [{table}] SET [{column}] = CASE [{column}] " +
                    "WHEN 5 THEN 4 WHEN 6 THEN 5 WHEN 12 THEN 6 WHEN 13 THEN 7 WHEN 14 THEN 8 WHEN 15 THEN 9 " +
                    $"ELSE [{column}] END WHERE [{column}] IN (5, 6, 12, 13, 14, 15);");
        }
    }
}
