using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Inventory;

/// <summary>
/// The internal code that identifies the cycle's stocking unit to the system, beside the symbol an
/// operator reads. One row per unit, so it resolves the unit rather than assuming its record id.
/// </summary>
public sealed class UnitOfMeasureInternalCodeSeeder : IDataSeeder
{
    public string Id => "ERPV2.UnitOfMeasureInternalCodeSeeder";
    public IReadOnlyCollection<string> Dependencies => ["ERPV2.UnitOfMeasureSeeder"];

    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        var unit = await c.RequireAsync<UnitOfMeasure>(x => x.Symbol == InventoryExampleDimension.Unit, ct);
        await c.EnsureAsync<UnitOfMeasureInternalCode>(x => x.UnitOfMeasure == unit.RecId,
            new() { UnitOfMeasure = unit.RecId, CodeSymbol = InternalCodeSymbol.Symbol }, ct);
    }
}
