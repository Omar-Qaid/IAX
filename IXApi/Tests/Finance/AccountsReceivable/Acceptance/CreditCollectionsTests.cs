using IAX.IXApi.Modules.Finance.CreditLimitManagement;
using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace IAX.IXApi.Tests;

public sealed partial class AccountsReceivableCycleStageTests
{
    [Fact]
    public async Task CreditCollections_reads_existing_tables_and_filters_adjustment_lines()
    {
        await using var database = await SqliteTestDatabase.CreateAsync();
        var db = database.Context;
        db.AddRange(new CredManGroup { GroupId = "GROUP", Name = "Credit group", DataAreaId = Company },
            new CredManReasonTable { ReasonId = "HOLD", Description = "Review", DataAreaId = Company },
            new CredManTable { CredManId = "H-1", CustAccount = "MISSING", SalesId = "SO-1", DataAreaId = Company },
            new CredManCreditLimitAdjTable { JournalId = "J-1", Description = "Adjustment", DataAreaId = Company },
            new CredManCreditLimitAdjTrans { JournalId = "J-1", CustAccount = "MISSING", CreditMaxNew = 12000, DataAreaId = Company },
            new CredManCreditLimitAdjTrans { JournalId = "J-2", CustAccount = "MISSING", CreditMaxNew = 500, DataAreaId = Company });
        await db.SaveChangesAsync();
        // A second company must not leak into the current-company reference pages.
        await db.Database.ExecuteSqlRawAsync("INSERT INTO CredManGroup (GroupId, Name, DataAreaId, IsDeleted, IsActive, RecVersion, RowVersion) VALUES ('OTHER', 'Other company', 'usmf', 0, 1, 1, X'00')");
        using var provider = CycleServices(db);
        using var scope = provider.CreateScope();
        var service = ActivatorUtilities.CreateInstance<CreditLimitService>(scope.ServiceProvider);
        Assert.Equal("GROUP", Assert.Single(await service.GroupsAsync(default)).GroupId);
        Assert.Equal("HOLD", Assert.Single(await service.ReasonsAsync(default)).ReasonId);
        Assert.Equal("H-1", Assert.Single(await service.HoldsAsync(default)).CredManId);
        Assert.Equal("J-1", Assert.Single(await service.AdjustmentsAsync(default)).JournalId);
        var line = Assert.Single(await service.AdjustmentLinesAsync("J-1", default));
        Assert.Equal(12000m, line.CreditMaxNew);
        Assert.Equal("", line.CustomerName);
        Assert.Empty(await service.AdjustmentLinesAsync("not-found", default));
    }
}
