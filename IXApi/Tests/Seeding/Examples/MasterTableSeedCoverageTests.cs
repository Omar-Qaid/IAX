using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Execution;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Registration;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.AccountsPayable;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.AccountsReceivable;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Administration;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.CashAndBank;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Communication;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Foundation;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Inventory;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Organization;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Tax;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Workflow;
using IAX.IXApi.Infrastructure.Persistence;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.Configuration;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace IAX.IXApi.Tests;

/// <summary>
/// Every table a module declares as master data has to be seeded by that module. The declaration lives in
/// each module's table catalog, so this reads the catalogs rather than a list kept here, and a table added
/// to a catalog without a seeder fails until one exists.
/// </summary>
[Collection(SeedingCollection.Name)]
public sealed class MasterTableSeedCoverageTests
{
    private static IEnumerable<(string Module, string Type)> DeclaredMasterTypes()
    {
        (string Module, IReadOnlySet<string> Types)[] catalogs =
        [
            ("AccountsPayable", AccountsPayableTableCatalog.MasterTypes),
            ("AccountsReceivable", AccountsReceivableTableCatalog.MasterTypes),
            ("Administration", AdministrationTableCatalog.MasterTypes),
            ("CashAndBank", CashAndBankTableCatalog.MasterTypes),
            ("Communication", CommunicationTableCatalog.MasterTypes),
            ("Foundation", FoundationTableCatalog.MasterTypes),
            ("GeneralLedger", GeneralLedgerTableCatalog.MasterTypes),
            ("Inventory", InventoryTableCatalog.MasterTypes),
            ("Organization", OrganizationTableCatalog.MasterTypes),
            ("Tax", TaxTableCatalog.MasterTypes),
            ("Workflow", WorkflowTableCatalog.MasterTypes),
        ];
        foreach (var (module, types) in catalogs)
            foreach (var type in types)
                yield return (module, type);
    }

    [Fact]
    public async Task Every_declared_master_table_is_seeded_by_its_module()
    {
        await using var database = await SqliteTestDatabase.CreateAsync();
        var db = database.Context;
        var configuration = new ConfigurationBuilder().Build();

        // Both profiles, in the order database initialization runs them: some master tables are the
        // baseline's (warehouses, unit conversions, sales pools, trade-agreement groups) and the rest the
        // example profile's, so only the combined run shows what an initialized company actually carries.
        using var baseline = new ServiceCollection().AddSingleton<ApplicationDbContext>(db).AddLogging()
            .AddSingleton<IConfiguration>(configuration).AddBaselineSeeding(configuration).BuildServiceProvider();
        await baseline.CreateScope().ServiceProvider.GetRequiredService<BaselineSeedRunner>().RunAsync();
        db.ChangeTracker.Clear();

        using var provider = new ServiceCollection().AddAllModulesPhaseOneSeeding().BuildServiceProvider();
        using var scope = provider.CreateScope();
        await new SeedRunner(db, scope.ServiceProvider.GetServices<IDataSeeder>().ToArray(),
            scope.ServiceProvider.GetServices<ISeedValidator>().ToArray()).RunAsync(2026, "master-coverage-test");

        var tables = db.Model.GetEntityTypes()
            .Where(entity => entity.GetTableName() != null)
            .GroupBy(entity => entity.ClrType.Name, StringComparer.Ordinal)
            .ToDictionary(group => group.Key, group => group.First().GetTableName()!, StringComparer.Ordinal);
        var counts = await CountsAsync(database.Connection);

        var unseeded = new List<string>();
        foreach (var (module, type) in DeclaredMasterTypes().OrderBy(x => x.Module + x.Type, StringComparer.Ordinal))
        {
            if (!tables.TryGetValue(type, out var table))
            {
                unseeded.Add($"{module}.{type}: declared as master data but no entity maps it to a table.");
                continue;
            }
            if (counts.TryGetValue(table, out var rows) && rows > 0) continue;
            unseeded.Add($"{module}.{type} (table {table}): declared as master data but the combined run seeded no rows.");
        }
        Assert.True(unseeded.Count == 0, string.Join(Environment.NewLine, unseeded));
    }

    private static async Task<Dictionary<string, long>> CountsAsync(SqliteConnection connection)
    {
        var tables = new List<string>();
        await using (var list = connection.CreateCommand())
        {
            list.CommandText = "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'";
            await using var reader = await list.ExecuteReaderAsync();
            while (await reader.ReadAsync()) tables.Add(reader.GetString(0));
        }
        var counts = new Dictionary<string, long>(StringComparer.Ordinal);
        foreach (var table in tables)
        {
            await using var count = connection.CreateCommand();
            count.CommandText = $"SELECT COUNT(*) FROM \"{table}\"";
            counts[table] = (long)(await count.ExecuteScalarAsync())!;
        }
        return counts;
    }
}
