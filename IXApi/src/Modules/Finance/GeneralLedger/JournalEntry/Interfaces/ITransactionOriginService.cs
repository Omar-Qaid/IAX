namespace IAX.IXApi.Modules.Finance.GeneralLedger.JournalEntry;

public interface ITransactionOriginService
{
    /// <summary>
    /// The general ledger, sales tax, customer and vendor transactions one voucher posted, optionally
    /// on one date. Read only.
    /// </summary>
    Task<(IReadOnlyList<TransactionOriginRow>? Rows, string? Error)> GetAsync(
        string voucher, DateTime? transDate, CancellationToken ct);
}
