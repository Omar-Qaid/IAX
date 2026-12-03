using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Inventory.ItemOrderSetup;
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

    /// <summary>D365: a quantity outside min / max / multiple warns; a compliant one says nothing.</summary>
    [Theory]
    [InlineData(4, "less than the minimum 5")]
    [InlineData(120, "more than the maximum 100")]
    [InlineData(12, "not a multiple of 5")]
    [InlineData(20, null)]
    public async Task Sales_order_quantity_modifiers_warn_without_refusing(int quantity, string? expected)
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        await using var db = new InventoryContext(new DbContextOptionsBuilder<InventoryContext>().UseSqlite(connection).Options);
        await db.Database.EnsureCreatedAsync();
        db.Add(new InventItemSalesSetup { DataAreaId = "dat", ItemDataAreaId = "dat", ItemId = "ITEM", InventDimId = "",
            LowestQty = 5, HighestQty = 100, MultipleQty = 5 });
        await db.SaveChangesAsync();

        var warning = await ItemOrderQuantityCheck.SalesWarningAsync(db, "dat", "ITEM", quantity, default);
        if (expected is null) Assert.Null(warning);
        else Assert.Contains(expected, warning);
    }

    /// <summary>
    /// D365: an order line with no site/warehouse (and none on the header) takes the item's sales
    /// default; a mandatory site refuses another site.
    /// </summary>
    [Fact]
    public async Task Sales_line_site_comes_from_the_item_default_and_a_mandatory_site_refuses_another()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        await using var db = new InventoryContext(new DbContextOptionsBuilder<InventoryContext>().UseSqlite(connection).Options);
        await db.Database.EnsureCreatedAsync();
        db.AddRange(
            new InventDim { DataAreaId = "dat", InventDimId = "DIM-JED", InventSiteId = "JED", InventLocationId = "MAIN" },
            new InventItemSalesSetup { DataAreaId = "dat", ItemDataAreaId = "dat", ItemId = "ITEM", InventDimId = "",
                InventDimIdDefault = "DIM-JED", MandatoryInventSite = 0 });
        await db.SaveChangesAsync();

        var defaulted = await ItemOrderSiteDefaults.ResolveSalesAsync(db, "dat", "ITEM", "", "", default);
        Assert.Equal(("JED", "MAIN", (string?)null), defaulted);
        var header = await ItemOrderSiteDefaults.ResolveSalesAsync(db, "dat", "ITEM", "RUH", "", default);
        Assert.Equal(("RUH", "", (string?)null), header);

        (await db.Set<InventItemSalesSetup>().SingleAsync()).MandatoryInventSite = 1;
        await db.SaveChangesAsync();
        var refused = await ItemOrderSiteDefaults.ResolveSalesAsync(db, "dat", "ITEM", "RUH", "", default);
        Assert.Contains("must be sold from site 'JED'", refused.Error);
    }

    /// <summary>
    /// D365 InventParameters.LockCounting: an item on an unposted counting journal is locked for
    /// other transactions, but not for that counting journal; off, nothing is locked.
    /// </summary>
    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Lock_counting_blocks_other_transactions_for_a_counted_item(bool lockCounting)
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        await using var db = new InventoryContext(new DbContextOptionsBuilder<InventoryContext>().UseSqlite(connection).Options);
        await db.Database.EnsureCreatedAsync();
        db.AddRange(
            new InventParameters { DataAreaId = "dat", LockCounting = lockCounting ? IAX.IXApi.Modules.Finance.Common.NoYes.Yes : IAX.IXApi.Modules.Finance.Common.NoYes.No },
            new InventJournalTable { DataAreaId = "dat", JournalId = "CNT-1", JournalNameId = "COUNT",
                JournalType = IAX.IXApi.Modules.Finance.Common.InventJournalType.Counting },
            new InventJournalTrans { DataAreaId = "dat", JournalId = "CNT-1", ItemId = "ITEM" });
        await db.SaveChangesAsync();

        var sales = await ProductLifecyclePolicy.ValidateAsync(db, "dat", "ITEM", ProductLifecycleProcess.Sales, default);
        if (lockCounting) Assert.Contains("locked by counting journal CNT-1", sales);
        else Assert.Null(sales);
        Assert.Null(await ProductLifecyclePolicy.ValidateAsync(db, "dat", "ITEM", ProductLifecycleProcess.Inventory, default, countingJournalId: "CNT-1"));
        Assert.Null(await ProductLifecyclePolicy.ValidateAsync(db, "dat", "OTHER", ProductLifecycleProcess.Sales, default));
    }
}
