using System.Data;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Execution;

/// <summary>The examples profile: an explicit run for one fiscal year in a single transaction. Startup uses <see cref="BaselineSeedRunner"/>.</summary>
public sealed class SeedRunner(ApplicationDbContext db, IEnumerable<IDataSeeder> seeders, IEnumerable<ISeedValidator> validators)
{
    /// <summary>
    /// Seeds one company. <paramref name="company"/> names it explicitly, which is how an installation keeps
    /// its own legal entity and the examples build their own: the one-per-company general ledger records — the
    /// ledger, its chart of accounts and its account structures — cannot be shared by two sets of setup.
    /// </summary>
    public async Task<SeedResult> RunAsync(int fiscalYear, string actor, CancellationToken ct = default,
        string? company = null)
    {
        if (fiscalYear is < 1 or > 9999) throw new ArgumentOutOfRangeException(nameof(fiscalYear));
        if (string.IsNullOrWhiteSpace(actor)) throw new ArgumentException("An audit actor is required.", nameof(actor));
        if (db.ChangeTracker.Entries().Any()) throw new InvalidOperationException("Run seeding in a fresh DI scope.");
        var ordered = new SeedDependencyResolver().Resolve(seeders);
        if (ordered.Count == 0) throw new InvalidOperationException("No phase-one seeders registered.");
        await using var seedLock = await new SeedLock(db).AcquireAsync(120, ct);
        // A named company is the one every query and business service in this run must see; without the
        // scope, the company filters fall back to the default company and a structure or journal this run
        // just wrote in the named company would be invisible to the service that wrote it.
        using var companyScope = string.IsNullOrWhiteSpace(company) ? null : db.UseDataArea(company);
        return await db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            try
            {
                var context = new SeedContext(db, fiscalYear, actor, company);
                foreach (var seeder in ordered)
                {
                    await seeder.SeedAsync(context, ct);
                    await new SeedExecutionHistory().RecordAsync(db, seeder.Id, context.Company, ct);
                }
                foreach (var validator in validators)
                    await validator.ValidateAsync(context, ct);
                await transaction.CommitAsync(ct);
                return new SeedResult(context.Company, ordered.Select(x => x.Id).ToArray());
            }
            catch
            {
                await transaction.RollbackAsync(CancellationToken.None);
                db.ChangeTracker.Clear();
                throw;
            }
        });
    }
}
