namespace IAX.IXApi.Modules.Finance.Tax;

public interface ITaxTransInquiryService
{
    /// <summary>
    /// The posted sales tax transactions of one voucher (optionally on one date), or of a date
    /// range when no voucher is given. Returns an error instead of rows when the query is invalid.
    /// </summary>
    Task<(IReadOnlyList<TaxTransInquiryRowDto>? Rows, string? Error)> GetAsync(
        string? voucher, DateTime? transDate, DateTime? fromDate, DateTime? toDate, CancellationToken ct = default);
}
