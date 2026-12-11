namespace IAX.IXApi.Modules.Finance.GeneralLedger.LedgerJournalTable;

public interface ILedgerJournalReversalService
{
    /// <summary>
    /// Reverses a posted general journal by creating and posting a mirrored journal.
    /// Returns (null, null) when the journal does not exist in the selected company.
    /// </summary>
    Task<(LedgerJournalPostResultDto? Result, string? Error)> ReverseAsync(long recId, DateTime? reversalDate, CancellationToken ct);

    /// <summary>
    /// D365 Voucher transactions &gt; Reverse transactions: what the voucher's reversal would cover.
    /// Only a voucher posted from a general journal that holds that voucher alone can be reversed here.
    /// </summary>
    Task<LedgerVoucherReversalPreviewDto> PreviewVoucherReversalAsync(string voucher, DateTime transDate, CancellationToken ct);

    /// <summary>Reverses one posted voucher through its general journal (see <see cref="ReverseAsync"/>).</summary>
    Task<(LedgerJournalPostResultDto? Result, string? Error)> ReverseVoucherAsync(LedgerVoucherReversalRequest request, CancellationToken ct);
}
