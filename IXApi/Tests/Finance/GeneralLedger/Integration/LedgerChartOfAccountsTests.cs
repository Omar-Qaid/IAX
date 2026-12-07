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

/// <summary>D365 Chart of accounts: unique names, the main account mask and delete restrictions.</summary>
public class LedgerChartOfAccountsTests
{
    [Theory]
    [InlineData("10000000", "", true)]
    [InlineData("123", "###", true)]
    [InlineData("12A", "###", false)]
    [InlineData("1234", "###", false)]
    [InlineData("CC-123", "CC-###", true)]
    [InlineData("cc-123", "CC-###", true)]
    [InlineData("AB-123", "&&-###", true)]
    [InlineData("A1-123", "&&-###", false)]
    public void Matches_the_main_account_mask(string value, string mask, bool expected) =>
        Assert.Equal(expected, LedgerChartOfAccountsService.MatchesMask(value, mask));

    [Fact]
    public async Task Keeps_names_unique_and_refuses_to_delete_a_chart_in_use()
    {
        await using var connection = await OpenAsync();
        await using var db = await NewContextAsync(connection);
        var service = new LedgerChartOfAccountsService(new TestUnitOfWork(db), new TestUser());

        var used = await service.AddAsync(new LedgerChartOfAccounts { Name = " KCG ", Description = "Group", MainAccountFormatMask = " ######## " });
        var withLedger = await service.AddAsync(new LedgerChartOfAccounts { Name = "UTC", Description = "Transport" });
        var unused = await service.AddAsync(new LedgerChartOfAccounts { Name = "PL", Description = "PLE" });
        Assert.Equal("KCG", used.Name);
        Assert.Equal("########", used.MainAccountFormatMask);
        Assert.Equal("dat", used.DataAreaId);
        await Assert.ThrowsAsync<ArgumentException>(() => service.AddAsync(new LedgerChartOfAccounts { Name = "KCG", Description = "Again" }));

        db.Add(new MainAccount { RecId = 1, MainAccountId = "10000000", Name = "Assets", LedgerChartOfAccounts = used.RecId, DataAreaId = "dat" });
        db.Add(new Ledger { RecId = 1, Name = "dat", ChartOfAccounts = withLedger.RecId, DataAreaId = "dat" });
        await db.SaveChangesAsync();

        Assert.Contains("main accounts", (await Assert.ThrowsAsync<ArgumentException>(() => service.RemoveAsync(used))).Message);
        Assert.Contains("ledger", (await Assert.ThrowsAsync<ArgumentException>(() => service.RemoveAsync(withLedger))).Message);
        await service.RemoveAsync(unused);
        Assert.Equal(2, await db.Set<LedgerChartOfAccounts>().AsNoTracking().CountAsync(x => !x.IsDeleted));
    }

    [Fact]
    public async Task New_main_accounts_must_match_the_chart_mask()
    {
        await using var connection = await OpenAsync();
        await using var db = await NewContextAsync(connection);
        var charts = new LedgerChartOfAccountsService(new TestUnitOfWork(db), new TestUser());
        var accounts = new MainAccountService(new TestUnitOfWork(db), new TestUser());
        var chart = await charts.AddAsync(new LedgerChartOfAccounts { Name = "KCG", Description = "Group", MainAccountFormatMask = "######" });

        var error = await Assert.ThrowsAsync<InvalidOperationException>(() =>
            accounts.AddAsync(new MainAccount { MainAccountId = "10000000", Name = "Assets", LedgerChartOfAccounts = chart.RecId }));
        Assert.Contains("mask", error.Message);
        var saved = await accounts.AddAsync(new MainAccount { MainAccountId = "100000", Name = "Assets", LedgerChartOfAccounts = chart.RecId });
        Assert.Equal("100000", saved.MainAccountId);
    }

    private static async Task<SqliteConnection> OpenAsync()
    {
        var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        return connection;
    }

    private static async Task<ChartContext> NewContextAsync(SqliteConnection connection)
    {
        var db = new ChartContext(new DbContextOptionsBuilder<ChartContext>().UseSqlite(connection).Options);
        await db.Database.EnsureCreatedAsync();
        return db;
    }

    private sealed class ChartContext(DbContextOptions<ChartContext> options) : DbContext(options)
    {
        protected override void OnModelCreating(ModelBuilder builder)
        {
            foreach (var type in new[] { typeof(LedgerChartOfAccounts), typeof(MainAccount), typeof(MainAccountCategory), typeof(Ledger) })
            {
                var entity = builder.Entity(type);
                entity.HasKey(nameof(MainAccount.RecId));
                entity.Ignore(nameof(MainAccount.RowVersion));
            }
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
