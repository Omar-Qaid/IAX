using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;

/// <summary>
/// The company's ledger and the chart it posts to, whatever they are called. A legal entity has exactly one
/// ledger and that ledger has one chart of accounts, so an example resolves them instead of naming its own:
/// a company the baseline profile already set up keeps its ledger, and the example's accounts are filed
/// under the chart that ledger actually uses.
/// </summary>
public static class InstallationLedger
{
    public static Task<Ledger> ResolveAsync(SeedContext c, CancellationToken ct) =>
        c.RequireAsync<Ledger>(x => x.DataAreaId == c.Company, ct);

    public static async Task<LedgerChartOfAccounts> ChartAsync(SeedContext c, CancellationToken ct)
    {
        var ledger = await ResolveAsync(c, ct);
        return await c.RequireAsync<LedgerChartOfAccounts>(x => x.RecId == ledger.ChartOfAccounts, ct);
    }
    /// <summary>
    /// The exchange-rate type the company's ledger converts with. Groups default to it and example rates are
    /// filed under it, so a converted amount finds its rate whichever profile set the ledger up.
    /// </summary>
    public static async Task<ExchangeRateType> ExchangeRateTypeAsync(SeedContext c, CancellationToken ct)
    {
        var ledger = await ResolveAsync(c, ct);
        return await c.RequireAsync<ExchangeRateType>(x => x.RecId == ledger.DefaultExchangeRateType, ct);
    }
}