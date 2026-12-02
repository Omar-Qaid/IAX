using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.Inventory.ItemOrderSetup;

/// <summary>
/// D365 default order settings (sales) for an order line's site and warehouse:
/// a line with no site takes the item's default site (and warehouse from the same default), after
/// the order header, whose site is copied to its lines; <c>MandatoryInventSite</c> /
/// <c>MandatoryInventLocation</c> on the item's default settings stop a line from using another one.
/// </summary>
public static class ItemOrderSiteDefaults
{
    public static async Task<(string SiteId, string WarehouseId, string? Error)> ResolveSalesAsync(
        DbContext db, string companyId, string itemId, string siteId, string warehouseId, CancellationToken ct)
    {
        if (db.Model.FindEntityType(typeof(InventItemSalesSetup)) is null) return (siteId, warehouseId, null);
        var setup = await db.Set<InventItemSalesSetup>().AsNoTracking()
            .Where(x => x.ItemDataAreaId == companyId && x.ItemId == itemId && x.InventDimId == string.Empty)
            .Select(x => new { x.InventDimIdDefault, x.MandatoryInventSite, x.MandatoryInventLocation })
            .FirstOrDefaultAsync(ct);
        if (setup is null || string.IsNullOrWhiteSpace(setup.InventDimIdDefault)) return (siteId, warehouseId, null);
        var defaults = await db.Set<InventDim>().AsNoTracking()
            .Where(x => x.DataAreaId == companyId && x.InventDimId == setup.InventDimIdDefault)
            .Select(x => new { x.InventSiteId, x.InventLocationId }).FirstOrDefaultAsync(ct);
        if (defaults is null) return (siteId, warehouseId, null);
        if (siteId.Length == 0) siteId = defaults.InventSiteId ?? string.Empty;
        if (warehouseId.Length == 0 && string.Equals(siteId, defaults.InventSiteId, StringComparison.OrdinalIgnoreCase))
            warehouseId = defaults.InventLocationId ?? string.Empty;
        if (setup.MandatoryInventSite == 1 && !string.Equals(siteId, defaults.InventSiteId, StringComparison.OrdinalIgnoreCase))
            return (siteId, warehouseId, $"Item '{itemId}' must be sold from site '{defaults.InventSiteId}' (mandatory site in its sales default order settings).");
        if (setup.MandatoryInventLocation == 1 && !string.Equals(warehouseId, defaults.InventLocationId, StringComparison.OrdinalIgnoreCase))
            return (siteId, warehouseId, $"Item '{itemId}' must be sold from warehouse '{defaults.InventLocationId}' (mandatory warehouse in its sales default order settings).");
        return (siteId, warehouseId, null);
    }
}
