using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Inventory.ProductLifecycle.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Inventory;

/// <summary>
/// The product lifecycle states a released product is given: Active, the default on release with nothing
/// blocked, and Obsolete, which stops new purchasing and selling. Lifecycle states are shared across legal
/// entities, so a state is looked up in any company before it is added, and an existing one is left as the
/// operator configured it.
/// </summary>
public sealed class EcoResProductLifecycleStateSeeder : IDataSeeder
{
    public const string Active = "Active";
    public const string Obsolete = "Obsolete";

    public string Id => "ERPV2.EcoResProductLifecycleStateSeeder";
    public IReadOnlyCollection<string> Dependencies => [];

    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        var states = new[]
        {
            new EcoResProductLifecycleState { StateId = Active, Description = "Active product",
                IsDefaultOnProductRelease = NoYes.No, BlockSales = NoYes.No, BlockPurchase = NoYes.No, BlockInventory = NoYes.No },
            new EcoResProductLifecycleState { StateId = Obsolete, Description = "Obsolete product: no new purchases or sales",
                IsDefaultOnProductRelease = NoYes.No, BlockSales = NoYes.Yes, BlockPurchase = NoYes.Yes, BlockInventory = NoYes.No },
        };
        // Only one state may be the default on release; Active takes it only when no state already does.
        var hasDefault = await c.Db.Set<EcoResProductLifecycleState>().IgnoreQueryFilters()
            .AnyAsync(x => !x.IsDeleted && x.IsDefaultOnProductRelease == NoYes.Yes, ct);
        foreach (var state in states)
        {
            if (await c.Db.Set<EcoResProductLifecycleState>().IgnoreQueryFilters().AnyAsync(x => x.StateId == state.StateId && !x.IsDeleted, ct))
                continue;
            if (state.StateId == Active && !hasDefault) state.IsDefaultOnProductRelease = NoYes.Yes;
            await c.AddMissingAsync<EcoResProductLifecycleState>(x => x.StateId == state.StateId, state, ct);
        }
    }
}
