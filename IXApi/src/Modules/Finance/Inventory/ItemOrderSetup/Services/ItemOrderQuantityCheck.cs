using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.Inventory.ItemOrderSetup;

/// <summary>
/// D365 default order settings (sales): when an order line quantity does not comply with the
/// item's minimum, maximum or multiple, the system <b>warns</b> - it does not refuse the line.
/// </summary>
public static class ItemOrderQuantityCheck
{
    public static async Task<string?> SalesWarningAsync(DbContext db, string companyId, string itemId, decimal quantity, CancellationToken ct)
    {
        if (db.Model.FindEntityType(typeof(InventItemSalesSetup)) is null || quantity <= 0) return null;
        var setup = await db.Set<InventItemSalesSetup>().AsNoTracking()
            .Where(x => x.ItemDataAreaId == companyId && x.ItemId == itemId && x.InventDimId == string.Empty)
            .Select(x => new { x.LowestQty, x.HighestQty, x.MultipleQty }).FirstOrDefaultAsync(ct);
        if (setup is null) return null;
        var problems = new List<string>();
        if (setup.LowestQty is > 0 && quantity < setup.LowestQty) problems.Add($"less than the minimum {setup.LowestQty:0.######}");
        if (setup.HighestQty is > 0 && quantity > setup.HighestQty) problems.Add($"more than the maximum {setup.HighestQty:0.######}");
        if (setup.MultipleQty is > 0 && quantity % setup.MultipleQty.Value != 0) problems.Add($"not a multiple of {setup.MultipleQty:0.######}");
        return problems.Count == 0 ? null
            : $"Warning: quantity {quantity:0.######} of item '{itemId}' is {string.Join(", ", problems)} in its sales default order settings.";
    }
}
