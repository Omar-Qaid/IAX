using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Inventory.InventTable;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Inventory;

/// <summary>
/// The warehouse settings for the cycle's stocked item: its counting group and its default receipt and
/// issue locations, taken from the warehouse the inventory example owns.
/// </summary>
public sealed class InventItemLocationSeeder : IDataSeeder
{
    public string Id => "ERPV2.InventItemLocationSeeder";

    public IReadOnlyCollection<string> Dependencies =>
        ["ERPV2.InventTableSeeder", "ERPV2.InventDimSeeder", "ERPV2.InventJournalNameSeeder", "ERPV2.InventLocationSeeder"];

    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        var item = await c.RequireAsync<InventTable>(x => x.ItemId == InventorySeedExample.StockItem, ct);
        var dimension = await c.RequireAsync<InventDim>(x => x.InventDimId == InventoryExampleDimension.InventDimId, ct);
        var countGroup = await c.RequireAsync<InventCountGroup>(x => x.CountGroupId == InventJournalSeedExample.CountGroup, ct);
        await c.EnsureAsync<InventItemLocation>(
            x => x.ItemId == item.ItemId && x.InventDimId == dimension.InventDimId,
            new()
            {
                ItemId = item.ItemId, InventDimId = dimension.InventDimId, CountGroupId = countGroup.CountGroupId,
                PickingLocationMaxQty = 500m, PickingLocationRefillMin = 50m,
                UseWmsOrder = NoYes.No, UseEmptyPalletLocation = NoYes.No
            }, ct);
    }
}

/// <summary>
/// The standard cost the cycle's stocked item is valued at, in the unit it is stocked in. The costing
/// version is the example's own, so an operator's own costing versions are left alone.
/// </summary>
public sealed class InventItemPriceSeeder : IDataSeeder
{
    public const string CostingVersion = "IV2-STD";

    public string Id => "ERPV2.InventItemPriceSeeder";

    public IReadOnlyCollection<string> Dependencies =>
        ["ERPV2.InventTableSeeder", "ERPV2.InventDimSeeder", "ERPV2.UnitOfMeasureSeeder"];

    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        var item = await c.RequireAsync<InventTable>(x => x.ItemId == InventorySeedExample.StockItem, ct);
        var dimension = await c.RequireAsync<InventDim>(x => x.InventDimId == InventoryExampleDimension.InventDimId, ct);
        var unit = await c.RequireAsync<UnitOfMeasure>(x => x.Symbol == InventoryExampleDimension.Unit, ct);
        await c.EnsureAsync<InventItemPrice>(
            x => x.ItemId == item.ItemId && x.InventDimId == dimension.InventDimId
                && x.VersionId == CostingVersion && x.PriceType == PreferredPriceType.CostPrice,
            new()
            {
                ItemId = item.ItemId, InventDimId = dimension.InventDimId, VersionId = CostingVersion,
                UnitId = unit.Symbol, CostingType = CostingType.StandardCost, PriceType = PreferredPriceType.CostPrice,
                Price = InventorySeedExample.PurchasePrice(InventorySeedExample.StockItem),
                PriceQty = 1m, PriceUnit = 1m, Markup = 0m
            }, ct);
    }
}

/// <summary>A scannable barcode for the cycle's stocked item, one scan to one stocking unit.</summary>
public sealed class InventItemBarcodeSeeder : IDataSeeder
{
    public const string Barcode = "IV2-0000000001";

    public string Id => "ERPV2.InventItemBarcodeSeeder";

    public IReadOnlyCollection<string> Dependencies =>
        ["ERPV2.InventTableSeeder", "ERPV2.InventDimSeeder", "ERPV2.UnitOfMeasureSeeder"];

    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        var item = await c.RequireAsync<InventTable>(x => x.ItemId == InventorySeedExample.StockItem, ct);
        var dimension = await c.RequireAsync<InventDim>(x => x.InventDimId == InventoryExampleDimension.InventDimId, ct);
        var unit = await c.RequireAsync<UnitOfMeasure>(x => x.Symbol == InventoryExampleDimension.Unit, ct);
        await c.EnsureAsync<InventItemBarcode>(x => x.ItemBarcode == Barcode,
            new()
            {
                ItemBarcode = Barcode, ItemId = item.ItemId, InventDimId = dimension.InventDimId,
                UnitId = unit.Symbol, Qty = 1m, Description = "Inventory cycle item barcode",
                UseForInput = NoYes.Yes, UseForPrinting = NoYes.Yes, Blocked = NoYes.No
            }, ct);
    }
}
