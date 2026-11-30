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
namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;
public sealed class ChartOfAccountsSeeder : IDataSeeder
{
    public string Id => "ERPV2.ChartOfAccountsSeeder";
    public IReadOnlyCollection<string> Dependencies => [];
    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {

        // A legal entity posts to one chart. A company the baseline profile already set up has one, and the
        // example files its accounts under that chart rather than adding a second one it could not post to.
        if (await c.Rows<LedgerChartOfAccounts>().AnyAsync(ct)) return;
        await c.EnsureAsync<LedgerChartOfAccounts>(x => x.Name == "APV2", new() { Name = "APV2", Description = "AP example chart", MainAccountFormatMask = "######" }, ct);
    }
}
