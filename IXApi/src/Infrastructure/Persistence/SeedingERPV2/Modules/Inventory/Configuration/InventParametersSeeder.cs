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
namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Inventory;
public sealed class InventParametersSeeder : IDataSeeder
{
    public string Id => "ERPV2.InventParametersSeeder";
    public IReadOnlyCollection<string> Dependencies => ["ERPV2.UnitOfMeasureSeeder", "ERPV2.InventLocationSeeder"];
    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {

        // InventParameters is one row per company. On an initialized company the baseline profile already
        // owns it, with its own journal selections, and those are the operator's choices: the example only
        // adds the row when missing and fills selections still left empty, never replacing a chosen one.
        // InventParametersService.GetReadiness requires all four journal selections.
        var parameters = await c.AddMissingAsync<InventParameters>(x => x.DataAreaId == c.Company, new()
        {
            DefaultUnitId = "EA",
            MultiSiteDefaultInventSiteId = "APV2-SITE",
            MultiSiteDefaultInventLocationId = "APV2-WH",
            MovementJournalNameId = InventJournalSeedExample.Name(InventJournalType.Movement),
            LossProfitJournalNameId = InventJournalSeedExample.Name(InventJournalType.Adjustment),
            TransferJournalNameId = InventJournalSeedExample.Name(InventJournalType.Transfer),
            CountJournalNameId = InventJournalSeedExample.Name(InventJournalType.Counting),
            MandatoryItemTaxGroup = NoYes.Yes
        }, ct);
        static string Fill(string? current, string proposed) => string.IsNullOrWhiteSpace(current) ? proposed : current;
        parameters.DefaultUnitId = Fill(parameters.DefaultUnitId, "EA");
        parameters.MultiSiteDefaultInventSiteId = Fill(parameters.MultiSiteDefaultInventSiteId, "APV2-SITE");
        parameters.MultiSiteDefaultInventLocationId = Fill(parameters.MultiSiteDefaultInventLocationId, "APV2-WH");
        parameters.MovementJournalNameId = Fill(parameters.MovementJournalNameId, InventJournalSeedExample.Name(InventJournalType.Movement));
        parameters.LossProfitJournalNameId = Fill(parameters.LossProfitJournalNameId, InventJournalSeedExample.Name(InventJournalType.Adjustment));
        parameters.TransferJournalNameId = Fill(parameters.TransferJournalNameId, InventJournalSeedExample.Name(InventJournalType.Transfer));
        parameters.CountJournalNameId = Fill(parameters.CountJournalNameId, InventJournalSeedExample.Name(InventJournalType.Counting));
        await c.Db.SaveChangesAsync(ct);
    }
}
