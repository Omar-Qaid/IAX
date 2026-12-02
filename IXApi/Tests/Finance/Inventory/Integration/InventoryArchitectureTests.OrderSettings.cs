using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Inventory.ProductLifecycle;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace IAX.IXApi.Tests;

public sealed partial class InventoryArchitectureTests
{
    /// <summary>
    /// D365 default order settings: Stopped = Yes on the sales (or inventory) settings blocks that
    /// process for the item, and only that process.
    /// </summary>
    [Fact]
    public async Task A_stopped_default_order_setting_blocks_only_its_own_process()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        await using var db = new InventoryContext(new DbContextOptionsBuilder<InventoryContext>().UseSqlite(connection).Options);
        await db.Database.EnsureCreatedAsync();
        db.AddRange(
            new InventItemSalesSetup { DataAreaId = "dat", ItemDataAreaId = "dat", ItemId = "ITEM", InventDimId = "", Stopped = 1 },
            new InventItemInventSetup { DataAreaId = "dat", ItemDataAreaId = "dat", ItemId = "ITEM", InventDimId = "", Stopped = 0 },
            // A site-specific row does not stop the item; only the default row does.
            new InventItemSalesSetup { DataAreaId = "dat", ItemDataAreaId = "dat", ItemId = "OTHER", InventDimId = "SITE-DIM", Stopped = 1 });
        await db.SaveChangesAsync();

        var sales = await ProductLifecyclePolicy.ValidateAsync(db, "dat", "ITEM", ProductLifecycleProcess.Sales, default);
        Assert.Contains("stopped for sales", sales);
        Assert.Null(await ProductLifecyclePolicy.ValidateAsync(db, "dat", "ITEM", ProductLifecycleProcess.Inventory, default));
        Assert.Null(await ProductLifecyclePolicy.ValidateAsync(db, "dat", "OTHER", ProductLifecycleProcess.Sales, default));
        Assert.Null(await ProductLifecyclePolicy.ValidateAsync(db, "other", "ITEM", ProductLifecycleProcess.Sales, default));
    }
}
