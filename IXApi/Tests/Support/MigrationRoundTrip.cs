using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

namespace IAX.IXApi.Tests;

/// <summary>
/// Exercises the upgrade path of an existing database: every migration after the initial <c>CreateDB</c> is
/// rolled back newest first and then applied again oldest first, so each one's Down and Up run against SQL Server.
/// Each step is generated against its target model, as <c>dotnet ef database update</c> does, so SQL Server can
/// rebuild the indexes that depend on an altered column.
/// </summary>
internal static class MigrationRoundTrip
{
    public static async Task DownAndUpAsync(DbContext db, IMigrationsAssembly migrations, IMigrationsSqlGenerator generator)
    {
        var finalizer = db.GetService<IModelRuntimeInitializer>();
        IModel? Target(Migration migration) => migration.TargetModel == null ? null
            : finalizer.Initialize(migration.TargetModel, designTime: true, validationLogger: null);

        var all = migrations.Migrations
            .Select(x => (Id: x.Key, Migration: migrations.CreateMigration(x.Value, db.Database.ProviderName!)))
            .ToList();
        var first = all.FindIndex(x => !x.Id.EndsWith("_CreateDB", StringComparison.Ordinal));
        if (first <= 0) return;

        for (var i = all.Count - 1; i >= first; i--)
            foreach (var command in generator.Generate(all[i].Migration.DownOperations, Target(all[i - 1].Migration)))
                await db.Database.ExecuteSqlRawAsync(command.CommandText);
        for (var i = first; i < all.Count; i++)
            foreach (var command in generator.Generate(all[i].Migration.UpOperations, Target(all[i].Migration)))
                await db.Database.ExecuteSqlRawAsync(command.CommandText);
    }
}
