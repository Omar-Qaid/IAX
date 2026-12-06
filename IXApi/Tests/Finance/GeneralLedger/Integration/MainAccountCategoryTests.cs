using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.GeneralLedger.LedgerAccount;
using System.Reflection;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace IAX.IXApi.Tests;

/// <summary>D365 Main account categories: reference IDs, unique names, Closed, delete and Link main accounts.</summary>
public class MainAccountCategoryTests
{
    [Fact]
    public async Task Assigns_user_reference_ids_from_1001_and_keeps_them_read_only()
    {
        await using var connection = await OpenAsync();
        await using var db = await NewContextAsync(connection);
        var service = new MainAccountCategoryService(new TestUnitOfWork(db), new TestUser());

        var cash = await service.AddAsync(Category(" CASH ", "Cash and bank", MainAccountType.Asset));
        var sales = await service.AddAsync(Category("SALES", "Sales revenue", MainAccountType.Revenue));
        Assert.Equal("CASH", cash.AccountCategory);
        Assert.Equal("dat", cash.DataAreaId);
        Assert.Equal(1001, cash.AccountCategoryRef);
        Assert.Equal(1002, sales.AccountCategoryRef);
        Assert.Equal(1002, sales.AccountCategoryDisplayOrder);

        db.ChangeTracker.Clear();
        var edited = await db.Set<MainAccountCategory>().SingleAsync(x => x.RecId == sales.RecId);
        edited.AccountCategoryRef = 5;
        edited.Description = "Revenue";
        await service.UpdateAsync(edited);
        db.ChangeTracker.Clear();
        Assert.Equal(1002, (await db.Set<MainAccountCategory>().SingleAsync(x => x.RecId == sales.RecId)).AccountCategoryRef);

        await Assert.ThrowsAsync<ArgumentException>(() => service.AddAsync(Category("CASH", "Duplicate", MainAccountType.Asset)));
    }

    [Fact]
    public async Task Refuses_to_delete_a_category_that_main_accounts_use()
    {
        await using var connection = await OpenAsync();
        await using var db = await NewContextAsync(connection);
        var service = new MainAccountCategoryService(new TestUnitOfWork(db), new TestUser());
        var used = await service.AddAsync(Category("AR", "Receivables", MainAccountType.Asset));
        var unused = await service.AddAsync(Category("OTHER", "Other", MainAccountType.Asset));
        db.Add(Account(1, "130100", used.AccountCategoryRef));
        await db.SaveChangesAsync();

        var error = await Assert.ThrowsAsync<ArgumentException>(() => service.RemoveAsync(used));
        Assert.Contains("130100", error.Message);
        await service.RemoveAsync(unused);
        Assert.Single(await db.Set<MainAccountCategory>().AsNoTracking().ToListAsync());
    }

    [Fact]
    public async Task Links_exactly_the_selected_main_accounts_and_refuses_closed_categories()
    {
        await using var connection = await OpenAsync();
        await using var db = await NewContextAsync(connection);
        var service = new MainAccountCategoryService(new TestUnitOfWork(db), new TestUser());
        var cash = await service.AddAsync(Category("CASH", "Cash", MainAccountType.Asset));
        var other = await service.AddAsync(Category("OTHER", "Other", MainAccountType.Asset));
        db.AddRange(Account(1, "110100", cash.AccountCategoryRef), Account(2, "110200", 0), Account(3, "110300", other.AccountCategoryRef));
        await db.SaveChangesAsync();

        var links = await service.LinkMainAccountsAsync(cash.RecId, [2, 3]);
        Assert.Equal(["110200", "110300"], links.Where(x => x.Linked).Select(x => x.MainAccountId));
        var accounts = await db.Set<MainAccount>().AsNoTracking().OrderBy(x => x.RecId).ToListAsync();
        Assert.Equal([0, cash.AccountCategoryRef, cash.AccountCategoryRef], accounts.Select(x => x.AccountCategoryRef));

        db.ChangeTracker.Clear();
        var closed = await db.Set<MainAccountCategory>().SingleAsync(x => x.RecId == other.RecId);
        closed.Closed = NoYes.Yes;
        await service.UpdateAsync(closed);
        await Assert.ThrowsAsync<ArgumentException>(() => service.LinkMainAccountsAsync(other.RecId, [1]));

        // A main account cannot newly take a closed category, but keeps one it already has.
        await Assert.ThrowsAsync<ArgumentException>(() => service.EnsureAssignableAsync(other.AccountCategoryRef, 0));
        await service.EnsureAssignableAsync(other.AccountCategoryRef, other.AccountCategoryRef);
        await Assert.ThrowsAsync<ArgumentException>(() => service.EnsureAssignableAsync(9999, 0));
    }

    private static MainAccountCategory Category(string name, string description, MainAccountType type) =>
        new() { AccountCategory = name, Description = description, AccountType = type };

    private static MainAccount Account(long recId, string id, int categoryRef) =>
        new() { RecId = recId, DataAreaId = "dat", MainAccountId = id, Name = id, Type = MainAccountType.Asset, CurrencyCode = "SAR", AccountCategoryRef = categoryRef };

    private static async Task<SqliteConnection> OpenAsync()
    {
        var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        return connection;
    }

    private static async Task<CategoryContext> NewContextAsync(SqliteConnection connection)
    {
        var db = new CategoryContext(new DbContextOptionsBuilder<CategoryContext>().UseSqlite(connection).Options);
        await db.Database.EnsureCreatedAsync();
        return db;
    }

    private sealed class CategoryContext(DbContextOptions<CategoryContext> options) : DbContext(options)
    {
        protected override void OnModelCreating(ModelBuilder builder)
        {
            var category = builder.Entity<MainAccountCategory>();
            category.HasKey(x => x.RecId);
            category.Ignore(x => x.RowVersion);
            var account = builder.Entity<MainAccount>();
            account.HasKey(x => x.RecId);
            account.Ignore(x => x.RowVersion);
        }
    }

    private sealed class TestUser : ICurrentUserService
    {
        public string GetCurrentUserId() => "tester";
        public string GetOwnerAccountId() => "owner";
        public string GetDataAreaId() => "dat";
    }

    private sealed class TestUnitOfWork(DbContext context) : IUnitOfWork
    {
        public DbContext Context => context;
        public Task<int> CompleteAsync(CancellationToken ct = default) => context.SaveChangesAsync(ct);
        public IGenericRepository<T> Repository<T>() where T : class
        {
            var proxy = DispatchProxy.Create<IGenericRepository<T>, InventoryCycleTests.CycleRepositoryProxy<T>>();
            ((InventoryCycleTests.CycleRepositoryProxy<T>)(object)proxy).Context = context;
            return proxy;
        }
        public Task BeginTransactionAsync(CancellationToken ct = default) => Task.CompletedTask;
        public Task CommitTransactionAsync(CancellationToken ct = default) => Task.CompletedTask;
        public Task RollbackTransactionAsync(CancellationToken ct = default) => Task.CompletedTask;
        public void Dispose() { }
    }
}
