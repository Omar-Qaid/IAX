namespace IAX.IXApi.Modules.Finance.GeneralLedger.LedgerJournalTable;

/// <summary>
/// D365 Voucher transactions &gt; Reverse transactions: the voucher to reverse and the reversal date.
/// With <see cref="UseExistingDate"/> the reversal posts on the voucher's own accounting date.
/// </summary>
public sealed class LedgerVoucherReversalRequest
{
    public string Voucher { get; set; } = string.Empty;
    public DateTime TransDate { get; set; }
    public bool UseExistingDate { get; set; }
    public DateTime? ReversalDate { get; set; }
    /// <summary>D365 Reason comment, kept in the reversal journal's description.</summary>
    public string? ReasonComment { get; set; }
}

/// <summary>What Reverse transactions would reverse: the voucher's lines, or why it cannot be reversed.</summary>
public sealed record LedgerVoucherReversalPreviewDto(int Vouchers, int Lines, string JournalNum, string? Error);
