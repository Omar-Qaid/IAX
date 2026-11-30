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
public sealed class ExchangeRateSeeder : IDataSeeder
{
    public string Id => "ERPV2.ExchangeRateSeeder";
    public IReadOnlyCollection<string> Dependencies => ["ERPV2.ExchangeRateCurrencyPairSeeder", "ERPV2.LedgerSeeder"];
    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {

        var type = await InstallationLedger.ExchangeRateTypeAsync(c, ct);
        var pair = await c.RequireAsync<ExchangeRateCurrencyPair>(x => x.ExchangeRateType == type.RecId && x.FromCurrencyCode == "USD" && x.ToCurrencyCode == "SAR", ct);
        var from = new DateTime(c.FiscalYear, 1, 1);
        await c.AddMissingAsync<ExchangeRate>(x => x.ExchangeRateCurrencyPair == pair.RecId && x.ValidFrom == from,
            new() { ExchangeRateCurrencyPair = pair.RecId, ExchangeRateValue = 3.75m, ValidFrom = from, ValidTo = new(c.FiscalYear, 12, 31) }, ct);
        var settlementDate = new DateTime(c.FiscalYear, 5, 20);
        await c.AddMissingAsync<ExchangeRate>(x => x.ExchangeRateCurrencyPair == pair.RecId && x.ValidFrom == settlementDate,
            new() { ExchangeRateCurrencyPair = pair.RecId, ExchangeRateValue = 3.80m, ValidFrom = settlementDate, ValidTo = new(c.FiscalYear, 12, 31) }, ct);
    }
}
