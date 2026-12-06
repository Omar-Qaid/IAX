using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Execution;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.CreditLimit;
using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace IAX.IXApi.Tests;

[Collection(SeedingCollection.Name)]
public sealed class CreditLimitSeedTests
{
    [Fact]
    public async Task All_credit_masters_seed_per_company_preserve_settings_and_validate_references()
    {
        await using var database = await SqliteTestDatabase.CreateAsync();
        var db = database.Context;
        var mapped = db.Model.GetEntityTypes().Select(x => x.ClrType.Name)
            .Where(x => x.StartsWith("CredMan", StringComparison.Ordinal)).OrderBy(x => x).ToArray();
        Assert.Equal(CreditLimitTableCatalog.MasterTypes.Concat(CreditLimitTableCatalog.TransactionTypes).OrderBy(x => x), mapped);
        using var provider = new ServiceCollection().AddCreditLimitPhaseOneSeeding().AddCreditLimitPhaseOneSeeding().BuildServiceProvider();
        var seeders = provider.GetServices<IDataSeeder>().ToArray();
        Assert.Equal(4, seeders.Length);
        var runner = new SeedRunner(db, seeders, provider.GetServices<ISeedValidator>());
        await runner.RunAsync(2026, "credit-masters", company: "dat");
        Assert.Equal(3, await db.Set<CredManGroup>().CountAsync());
        Assert.Equal(3, await db.Set<CredManReasonTable>().CountAsync());
        Assert.Equal(3, await db.Set<CredManStatusCheckSetup>().CountAsync());
        var parameters = await db.Set<CredManParameters>().SingleAsync();
        var id = parameters.RecId;
        parameters.CreditLimitAllowManualEditing = 1;
        await db.SaveChangesAsync(); db.ChangeTracker.Clear();
        await runner.RunAsync(2026, "credit-masters", company: "dat");
        var retained = await db.Set<CredManParameters>().SingleAsync();
        Assert.Equal(id, retained.RecId);
        Assert.Equal(1, retained.CreditLimitAllowManualEditing);
        Assert.Equal(3, await db.Set<CredManGroup>().CountAsync());
        db.ChangeTracker.Clear();
        await runner.RunAsync(2026, "credit-masters", company: "usmf");
        Assert.Equal(6, await db.Set<CredManGroup>().IgnoreQueryFilters().CountAsync());
        Assert.Equal(2, await db.Set<CredManParameters>().IgnoreQueryFilters().CountAsync());
        Assert.Empty(await db.Set<CredManTable>().ToListAsync());
        Assert.Empty(await db.Set<CredManBlockReason>().ToListAsync());
        Assert.Empty(await db.Set<CredManCreditLimitAdjTable>().ToListAsync());
        Assert.Empty(await db.Set<CredManCreditLimitAdjTrans>().ToListAsync());
        db.ChangeTracker.Clear();
        db.Add(new CredManReasonTable { ReasonId = "OTHER", DataAreaId = "usmf" });
        await db.SaveChangesAsync(); db.ChangeTracker.Clear();
        parameters = await db.Set<CredManParameters>().SingleAsync(x => x.DataAreaId == "dat");
        parameters.ReleaseReasonReady = "OTHER";
        db.Remove(await db.Set<CredManGroup>().SingleAsync(x => x.DataAreaId == "dat" && x.GroupId == "CLV2-USD"));
        await db.SaveChangesAsync(); db.ChangeTracker.Clear();
        await Assert.ThrowsAsync<InvalidOperationException>(() => runner.RunAsync(2026, "credit-masters", company: "dat"));
        Assert.False(await db.Set<CredManGroup>().AnyAsync(x => x.DataAreaId == "dat" && x.GroupId == "CLV2-USD"));
        Assert.Equal("OTHER", (await db.Set<CredManParameters>().SingleAsync(x => x.DataAreaId == "dat")).ReleaseReasonReady);
        db.ChangeTracker.Clear();
        var checkpoint = await db.Set<CredManStatusCheckSetup>().SingleAsync(x => x.DocumentStatus == 7);
        checkpoint.DocumentStatus = 99;
        parameters = await db.Set<CredManParameters>().SingleAsync(x => x.DataAreaId == "dat");
        parameters.ReleaseReasonReady = CredManReasonTableSeeder.Ready;
        await db.SaveChangesAsync(); db.ChangeTracker.Clear();
        await Assert.ThrowsAsync<InvalidOperationException>(() => new CreditLimitPhaseOneValidator().ValidateAsync(new SeedContext(db, 2026, "test", "dat"), default));
    }
}
