using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Foundation;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;

/// <summary>The company chart of accounts. An account that already exists is left as the operator keeps it.</summary>
public sealed class BaselineMainAccountSeeder : IBaselineSeeder
{
    public const string SeederId = "Finance.GeneralLedger.MainAccounts";
    public string Id => SeederId;
    public IReadOnlyCollection<string> Dependencies => [BaselineCompanySeeder.SeederId, BaselineLedgerSeeder.SeederId];

    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        // Every account belongs to the ledger's chart, so the chart is resolved first and carried onto each
        // account; an account filed under no chart cannot be resolved by posting or by an account structure.
        var ledger = await c.RequireAsync<Ledger>(x => x.DataAreaId == c.Company, ct);
        var chart = await c.RequireAsync<LedgerChartOfAccounts>(x => x.RecId == ledger.ChartOfAccounts, ct);
        foreach (var account in GeneralLedgerBaselineCatalog.Load().MainAccounts)
        {
            var seeded = await c.AddMissingAsync<MainAccount>(x => x.MainAccountId == account.MainAccountId, new()
            {
                MainAccountId = account.MainAccountId, Name = account.Name, Type = account.Type, CurrencyCode = account.CurrencyCode,
                LedgerChartOfAccounts = chart.RecId, ConsolidationMainAccount = account.ConsolidationMainAccount,
                GroupLevel01 = account.GroupLevel01, GroupLevel02 = account.GroupLevel02, GroupLevel03 = account.GroupLevel03
            }, ct);
            if (seeded.LedgerChartOfAccounts == 0) seeded.LedgerChartOfAccounts = chart.RecId;
        }
        await c.Db.SaveChangesAsync(ct);
    }
}
