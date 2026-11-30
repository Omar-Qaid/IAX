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
public sealed class ExchangeRateCurrencyPairSeeder : IDataSeeder
{
    public string Id => "ERPV2.ExchangeRateCurrencyPairSeeder";
    public IReadOnlyCollection<string> Dependencies => ["ERPV2.ExchangeRateTypeSeeder", "ERPV2.LedgerSeeder"];
    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {

        var type = await InstallationLedger.ExchangeRateTypeAsync(c, ct);
        await c.AddMissingAsync<ExchangeRateCurrencyPair>(x => x.ExchangeRateType == type.RecId && x.FromCurrencyCode == "USD" && x.ToCurrencyCode == "SAR",
            new() { ExchangeRateType = type.RecId, FromCurrencyCode = "USD", ToCurrencyCode = "SAR", ExchangeRateDisplayFactor = ExchangeRateDisplayFactor.One }, ct);
    }
}
