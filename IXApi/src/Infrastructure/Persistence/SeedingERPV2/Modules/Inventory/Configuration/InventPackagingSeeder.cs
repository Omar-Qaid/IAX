using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Inventory;

/// <summary>The packaging group the cycle's released product is filed under.</summary>
public sealed class InventPackagingGroupSeeder : IDataSeeder
{
    public const string PackagingGroup = "IV2-PACK";

    public string Id => "ERPV2.InventPackagingGroupSeeder";
    public IReadOnlyCollection<string> Dependencies => [];

    public Task SeedAsync(SeedContext c, CancellationToken ct) =>
        c.EnsureAsync<InventPackagingGroup>(x => x.PackagingGroupId == PackagingGroup,
            new() { PackagingGroupId = PackagingGroup, Name = "Inventory cycle packaging group" }, ct);
}

/// <summary>
/// How much of the cycle's unit fits in one package. The row is dimension-specific, so it resolves the
/// site and warehouse combination the inventory example owns rather than assuming a blank dimension.
/// </summary>
public sealed class InventPackagingUnitSeeder : IDataSeeder
{
    public string Id => "ERPV2.InventPackagingUnitSeeder";

    public IReadOnlyCollection<string> Dependencies =>
        ["ERPV2.InventPackagingGroupSeeder", "ERPV2.InventDimSeeder", "ERPV2.UnitOfMeasureSeeder"];

    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        var dimension = await c.RequireAsync<InventDim>(x => x.InventDimId == InventoryExampleDimension.InventDimId, ct);
        var unit = await c.RequireAsync<UnitOfMeasure>(x => x.Symbol == InventoryExampleDimension.Unit, ct);
        await c.EnsureAsync<InventPackagingUnit>(
            x => x.InventDimId == dimension.InventDimId && x.Unit == unit.Symbol && x.ItemCode == TableGroupAll.Group,
            new()
            {
                ItemCode = TableGroupAll.Group, InventDimId = dimension.InventDimId,
                Unit = unit.Symbol, Factor = 12m
            }, ct);
    }
}

/// <summary>The identifiers the inventory example's item detail rows are keyed by.</summary>
public static class InventoryExampleDimension
{
    /// <summary>The site and warehouse combination <c>InventDimSeeder</c> creates.</summary>
    public const string InventDimId = "APV2-DIM";
    /// <summary>The unit the released product is stocked, bought and sold in.</summary>
    public const string Unit = "EA";
}
