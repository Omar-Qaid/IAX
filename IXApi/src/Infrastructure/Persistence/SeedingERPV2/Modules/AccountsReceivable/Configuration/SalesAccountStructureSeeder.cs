using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;
namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.AccountsReceivable;

/// <summary>
/// The AR example's ledger dimensions. On a company without the baseline, a second structure is used rather
/// than a wider purchase one, because an activated structure cannot be redefined and its main-account ranges
/// must not overlap the purchase structure. On a baseline company the accounts resolve under BS/PL.
/// </summary>
public sealed class SalesAccountStructureSeeder : IDataSeeder
{
    public string Id => "ERPV2.SalesAccountStructureSeeder";
    public IReadOnlyCollection<string> Dependencies => ["ERPV2.MainAccountSeeder", "ERPV2.LedgerSeeder"];
    public Task SeedAsync(SeedContext c, CancellationToken ct) =>
        ExampleAccountStructure.EnsureAsync(c, "ARV2", "AR example main accounts",
            "181006..181007;281003..281005;481003;681004..681005", GeneralLedgerSeedExample.AccountsReceivableAccounts, ct);
}
