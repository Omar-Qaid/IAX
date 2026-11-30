using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Administration.BackgroundJobs.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Administration;

/// <summary>
/// The batch framework's setup: the singleton operational switch, the default batch group a server serves,
/// and an all-day active period. Each is added only when missing; an administrator's switch, group capacity
/// or period window is never reset, and existing jobs keep whatever group and period they were given.
/// </summary>
public sealed class BatchSetupSeeder : IDataSeeder
{
    public const string DefaultGroup = "DEFAULT";
    public const string AllDayPeriod = "ALLDAY";
    private const int LastSecondOfDay = 86399;

    public string Id => "ERPV2.BatchSetupSeeder";
    public IReadOnlyCollection<string> Dependencies => ["ERPV2.SysSettingsSeeder"];

    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        // One row per installation, with no company column; Id 1 is the row the batch runner reads.
        if (!await c.Db.Set<BatchSettings>().AnyAsync(x => x.Id == 1, ct))
        {
            c.Db.Set<BatchSettings>().Add(new BatchSettings { Id = 1, Enabled = true, PollIntervalSeconds = 30 });
            await c.Db.SaveChangesAsync(ct);
        }

        await c.AddMissingAsync<SysBackgroundJobGroup>(x => x.GroupCode == DefaultGroup, new()
        {
            GroupCode = DefaultGroup, Description = "Default batch group", SchedulingPriority = 1, MaxConcurrency = 1
        }, ct);

        await c.AddMissingAsync<SysBackgroundJobActivePeriod>(x => x.Code == AllDayPeriod, new()
        {
            Code = AllDayPeriod, Name = "All day",
            FromTimeUtc = 0, ToTimeUtc = LastSecondOfDay, FromTimeLocal = 0, ToTimeLocal = LastSecondOfDay
        }, ct);
    }
}
