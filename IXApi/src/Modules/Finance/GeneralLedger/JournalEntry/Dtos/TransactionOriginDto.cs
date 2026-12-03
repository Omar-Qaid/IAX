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

/// <summary>
/// One entry of D365 Audit trail (TransactionLog) for a voucher: the posting that created it, who ran
/// it and when. CreatedId is the posting's transaction id, or the journal entry when none was stored.
/// </summary>
public sealed record AuditTrailRow(
    long CreatedId,
    string Type,
    string Description,
    string CreatedBy,
    DateTime? CreatedAt,
    string JournalNumber);
