namespace IAX.IXApi.Modules.Finance.GeneralLedger.JournalEntry;

/// <summary>
/// One posted general ledger line as the voucher transactions inquiry reads it: the journal and
/// voucher it belongs to, the account it hit, and its amounts in transaction and accounting currency.
/// The trailing values feed the D365 General tab (Origin, Type, Period, Amount, Reversed groups).
/// </summary>
public sealed record LedgerTransVoucherRow(
    long RecId,
    string JournalNumber,
    string Voucher,
    DateTime TransDate,
    bool YearClosed,
    string LedgerAccount,
    string AccountName,
    string Description,
    string CurrencyCode,
    decimal AmountCur,
    decimal AmountMst,
    string PostingType,
    string MainAccountId = "",
    string DocumentNumber = "",
    DateTime? DocumentDate = null,
    string PostingLayer = "",
    string PeriodType = "",
    string TransactionType = "",
    bool Crediting = false,
    bool Correction = false,
    decimal Quantity = 0m,
    decimal AmountReporting = 0m,
    DateTime? ReportingDate = null,
    int Level = 0,
    bool Reversed = false);

/// <summary>
/// One line of D365 Reversed tracing: a posted ledger line of a reversed general journal or of the
/// journal that reversed it. The reversal is linked through LedgerJournalTable.OriginalJournalNum.
/// </summary>
public sealed record ReversedTracingRow(
    long RecId,
    string Module,
    string JournalNumber,
    string Voucher,
    DateTime TransDate,
    string Number,
    string Name,
    string Text,
    string CurrencyCode,
    decimal AmountCur,
    decimal AmountMst,
    string Table,
    bool IsReversal);
