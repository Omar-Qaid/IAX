using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Inventory;

/// <summary>
/// The inventory journal accounts' ledger dimensions. On a company without the baseline a third structure is
/// used, since an activated structure cannot be redefined to add these codes; on a baseline company they
/// resolve under BS/PL, which already own every main account range on the ledger.
/// </summary>
public sealed class InventoryAccountStructureSeeder : IDataSeeder
{
    public string Id => "ERPV2.InventoryAccountStructureSeeder";
    public IReadOnlyCollection<string> Dependencies => ["ERPV2.MainAccountSeeder", "ERPV2.LedgerSeeder"];
    public Task SeedAsync(SeedContext c, CancellationToken ct) =>
        ExampleAccountStructure.EnsureAsync(c, "IV2", "Inventory example main accounts",
            string.Join(';', GeneralLedgerSeedExample.InventoryJournalAccounts), GeneralLedgerSeedExample.InventoryJournalAccounts, ct);
}
