using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.AccountsPayable;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Administration.NumberSequences;
using IAX.IXApi.Modules.Finance.Inventory.InventTable;
using IAX.IXApi.Modules.Finance.Inventory.ProductCategories.Entities;
using IAX.IXApi.Modules.Finance.Foundation.Dimensions.LedgerDimension;
using IAX.IXApi.Modules.Finance.Foundation.Dimensions.AccountStructure;
using Microsoft.EntityFrameworkCore;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;
namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Foundation;
public sealed class CurrencySeeder : IDataSeeder
{
    public string Id => "ERPV2.CurrencySeeder";
    public IReadOnlyCollection<string> Dependencies => [];
    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {

        // The ISO code and the rounding rules are what the cycles depend on, so those are converged. The
        // display name and symbol are the installation's own, and a company that already names its
        // currencies keeps those names.
        //
        // CurrencyCode is unique across the installation (AK_Currency_CurrencyCode), not per company: the
        // baseline company may already own it while this run seeds a different legal entity. An existing
        // currency is found wherever it lives and only checked; it is never added a second time.
        foreach (var (code, label) in new[] { ("SAR", "Saudi Riyal"), ("USD", "US Dollar") })
        {
            var shared = await c.Db.Set<Currency>().IgnoreQueryFilters().FirstOrDefaultAsync(x => x.CurrencyCode == code, ct);
            if (shared != null)
            {
                if (shared.IsDeleted)
                    throw new InvalidOperationException($"Currency {code} is deleted; no amount can be posted in it.");
                if (shared.CurrencyCodeIso != code || shared.RoundingPrecision != 0.01m
                    || shared.RoundOffPurch != 0.01m || shared.RoundOffSales != 0.01m)
                    throw new InvalidOperationException($"Conflicting Currency {code} rounding or ISO code; existing data was preserved.");
                continue;
            }
            await c.EnsureAsync<Currency>(x => x.CurrencyCode == code, new() { CurrencyCode = code, CurrencyCodeIso = code, Txt = label, Symbol = code,
                RoundingPrecision = 0.01m, RoundOffPurch = 0.01m, RoundOffSales = 0.01m }, ct,
                nameof(Currency.CurrencyCodeIso), nameof(Currency.RoundingPrecision),
                nameof(Currency.RoundOffPurch), nameof(Currency.RoundOffSales));
        }
    }
}
