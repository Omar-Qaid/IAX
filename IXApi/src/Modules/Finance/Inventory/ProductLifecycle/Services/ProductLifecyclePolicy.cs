using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Inventory.ProductLifecycle.Entities;
using Microsoft.EntityFrameworkCore;
using ReleasedItem = IAX.IXApi.Modules.Finance.Entities.InventTable;

namespace IAX.IXApi.Modules.Finance.Inventory.ProductLifecycle;

public enum ProductLifecycleProcess { Sales, Purchase, Inventory }

public static class ProductLifecyclePolicy
{
    /// <summary>
    /// Whether the item may take part in a sales, purchase or inventory transaction: its product
    /// lifecycle state must not block the process, and (D365 default order settings) the item's
    /// <c>Stopped</c> flag for that process must be No.
    /// </summary>
    public static async Task<string?> ValidateAsync(DbContext db, string companyId, string itemId,
        ProductLifecycleProcess process, CancellationToken ct, string? countingJournalId = null)
    {
        if (db.Model.FindEntityType(typeof(ReleasedItem)) is null) return null;
        var stateId = await db.Set<ReleasedItem>().AsNoTracking()
            .Where(x => x.DataAreaId == companyId && x.ItemId == itemId)
            .Select(x => x.ProductLifecycleStateId).FirstOrDefaultAsync(ct);
        if (!string.IsNullOrEmpty(stateId))
        {
            var state = await db.Set<EcoResProductLifecycleState>().AsNoTracking()
                .FirstOrDefaultAsync(x => x.StateId == stateId, ct);
            if (state is null) return $"Product status '{stateId}' is not configured.";
            var blocked = process switch
            {
                ProductLifecycleProcess.Sales => state.BlockSales == NoYes.Yes,
                ProductLifecycleProcess.Purchase => state.BlockPurchase == NoYes.Yes,
                _ => state.BlockInventory == NoYes.Yes
            };
            if (blocked) return $"Product status '{stateId}' blocks {process.ToString().ToLowerInvariant()} transactions.";
        }
        if (await StoppedAsync(db, companyId, itemId, process, ct))
            return $"Item '{itemId}' is stopped for {process.ToString().ToLowerInvariant()} in its default order settings.";
        return await CountingLockAsync(db, companyId, itemId, countingJournalId, ct);
    }

    /// <summary>
    /// D365 InventParameters.LockCounting: while an item is on an unposted counting journal, no other
    /// inventory transaction may change it. The counting journal itself is excepted.
    /// </summary>
    private static async Task<string?> CountingLockAsync(DbContext db, string companyId, string itemId, string? countingJournalId, CancellationToken ct)
    {
        if (db.Model.FindEntityType(typeof(IAX.IXApi.Modules.Finance.Entities.InventParameters)) is null
            || db.Model.FindEntityType(typeof(InventJournalTable)) is null) return null;
        var locking = await db.Set<IAX.IXApi.Modules.Finance.Entities.InventParameters>().AsNoTracking()
            .AnyAsync(x => x.DataAreaId == companyId && x.LockCounting == NoYes.Yes, ct);
        if (!locking) return null;
        var journal = await (from header in db.Set<InventJournalTable>().AsNoTracking()
                             join line in db.Set<InventJournalTrans>().AsNoTracking()
                                 on new { header.DataAreaId, header.JournalId } equals new { line.DataAreaId, line.JournalId }
                             where header.DataAreaId == companyId && header.JournalType == InventJournalType.Counting
                                 && header.Posted == NoYes.No && line.ItemId == itemId
                                 && (countingJournalId == null || header.JournalId != countingJournalId)
                             select header.JournalId).FirstOrDefaultAsync(ct);
        return journal is null ? null
            : $"Item '{itemId}' is locked by counting journal {journal} (inventory parameters lock items during counting).";
    }

    /// <summary>D365 InventItemSalesSetup / InventItemPurchSetup / InventItemInventSetup.Stopped (default row).</summary>
    private static async Task<bool> StoppedAsync(DbContext db, string companyId, string itemId,
        ProductLifecycleProcess process, CancellationToken ct) => process switch
    {
        ProductLifecycleProcess.Sales => db.Model.FindEntityType(typeof(InventItemSalesSetup)) is not null
            && await db.Set<InventItemSalesSetup>().AsNoTracking().AnyAsync(x => x.ItemDataAreaId == companyId
                && x.ItemId == itemId && x.InventDimId == string.Empty && x.Stopped == 1, ct),
        ProductLifecycleProcess.Purchase => db.Model.FindEntityType(typeof(InventItemPurchSetup)) is not null
            && await db.Set<InventItemPurchSetup>().AsNoTracking().AnyAsync(x => x.ItemDataAreaId == companyId
                && x.ItemId == itemId && x.InventDimId == string.Empty && x.Stopped == 1, ct),
        _ => db.Model.FindEntityType(typeof(InventItemInventSetup)) is not null
            && await db.Set<InventItemInventSetup>().AsNoTracking().AnyAsync(x => x.ItemDataAreaId == companyId
                && x.ItemId == itemId && x.InventDimId == string.Empty && x.Stopped == 1, ct),
    };
}
