namespace IAX.IXApi.Modules.Finance.GeneralLedger.JournalEntry;

public interface ILedgerTransVoucherService
{
    /// <summary>
    /// Posted ledger lines of the selected company, optionally narrowed to one voucher, one main
    /// account (D365 LedgerTransAccount, "Transactions for &lt;account&gt;") and an accounting date
    /// range. Posted accounting is read only; nothing here changes a voucher.
    /// </summary>
    Task<(IReadOnlyList<LedgerTransVoucherRow>? Rows, string? Error)> GetAsync(
        string? voucher, string? mainAccount, DateTime? fromDate, DateTime? toDate, CancellationToken ct);

    /// <summary>Posted ledger lines of one voucher and date range, for every main account.</summary>
    Task<(IReadOnlyList<LedgerTransVoucherRow>? Rows, string? Error)> GetAsync(
        string? voucher, DateTime? fromDate, DateTime? toDate, CancellationToken ct);
}
