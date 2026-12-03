namespace IAX.IXApi.Modules.Finance.GeneralLedger.JournalEntry;

/// <summary>
/// One line of D365 Transaction origin (LedgerTransBase): everything one voucher posted on one date,
/// across the general ledger and the subledgers. AccountType names the module (Ledger, SalesTax,
/// Customer, Vendor) and Table names the table the line was read from.
/// </summary>
public sealed record TransactionOriginRow(
    string Id,
    string AccountType,
    string Voucher,
    DateTime TransDate,
    string Account,
    string Name,
    string Description,
    string CurrencyCode,
    decimal AmountCur,
    decimal AmountMst,
    decimal AmountReporting,
    string Table);
