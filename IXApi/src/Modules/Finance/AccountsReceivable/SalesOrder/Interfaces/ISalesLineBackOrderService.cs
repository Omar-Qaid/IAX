namespace IAX.IXApi.Modules.Finance.AccountsReceivable.SalesOrder;

public interface ISalesLineBackOrderService
{
    Task<(IReadOnlyList<SalesLineBackOrderRow>? Rows, string? Error)> GetAsync(DateTime backorderDate, string? custAccount, CancellationToken ct);
}
