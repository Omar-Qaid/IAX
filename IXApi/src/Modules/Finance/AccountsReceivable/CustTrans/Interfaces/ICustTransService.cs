using IAX.IXApi.Infrastructure.Persistence.Services;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable;

public interface ICustTransService : IBaseService<CustTrans>
{
    Task<List<CustTransInquiryRow>> GetTransactionsAsync(string accountNum, CancellationToken ct);

    /// <summary>
    /// Reads the transactions of every customer account that shares the party of <paramref name="accountNum"/>,
    /// across the legal entities the user may read (D365 CustTrans "Global transactions").
    /// </summary>
    /// <param name="accountNum">The customer in the current company.</param>
    /// <param name="companies">The legal entities to include; empty for all of them.</param>
    Task<CustGlobalTransactionsDto?> GetGlobalTransactionsAsync(string accountNum, IReadOnlyCollection<string> companies, CancellationToken ct);

    Task<Common.PartyOpenBalanceCurrencyDto?> GetBalanceCurrencyAsync(string accountNum, CancellationToken ct);
    /// <summary>
    /// Reads the open customer balance from CustTransOpen, for one customer or for all of them.
    /// </summary>
    /// <param name="accountNum">The customer, or null for every customer in the company.</param>
    /// <param name="asOfDate">Excludes transactions dated after this date; defaults to today.</param>
    Task<CustOpenBalanceDto> GetOpenBalanceAsync(string? accountNum, DateTime? asOfDate, CancellationToken ct);

    Task<CustStatementDto> GetStatementAsync(string accountNum, DateTime fromDate, DateTime toDate, CancellationToken ct);

    Task<CustAgingDto> GetAgingAsync(string accountNum, DateTime balanceAsOf, DateTime agingAsOf, CancellationToken ct);
}
