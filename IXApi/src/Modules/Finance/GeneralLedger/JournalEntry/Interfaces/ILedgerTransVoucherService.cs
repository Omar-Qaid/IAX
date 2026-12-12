namespace IAX.IXApi.Modules.Finance.GeneralLedger.JournalEntry;

public interface ILedgerTransVoucherService
{
    /// <summary>
    /// Posted ledger lines of the selected company, optionally narrowed to one voucher, one main
    /// account (D365 LedgerTransAccount, "Transactions for &lt;account&gt;") and an accounting date
    /// range. Posted accounting is read only; nothing here changes a voucher.
    /// </summary>
    Task<(IReadOnlyList<LedgerTransVoucherRow>? Rows, string? Error)> GetAsync(
        string? voucher, string? mainAccount, DateTime? fromDate, DateTime? toDate, CancellationToken ct,
        string? journalNumber = null);

    /// <summary>Posted ledger lines of one voucher and date range, for every main account.</summary>
    Task<(IReadOnlyList<LedgerTransVoucherRow>? Rows, string? Error)> GetAsync(
        string? voucher, DateTime? fromDate, DateTime? toDate, CancellationToken ct);

    /// <summary>
    /// D365 Reversed tracing of one voucher: the posted ledger lines of the reversed journal and of
    /// the journal that reversed it. Empty when the voucher's journal took part in no reversal.
    /// </summary>
    Task<(IReadOnlyList<ReversedTracingRow>? Rows, string? Error)> GetReversedTracingAsync(
        string voucher, DateTime? transDate, CancellationToken ct);
}
