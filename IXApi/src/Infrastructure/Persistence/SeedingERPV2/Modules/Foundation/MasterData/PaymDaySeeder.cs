using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Foundation;

/// <summary>D365 payment days: a weekly and a monthly example, not attached to any payment terms.</summary>
public sealed class PaymDaySeeder : IDataSeeder
{
    public string Id => "ERPV2.Foundation.PaymDaySeeder";
    public IReadOnlyCollection<string> Dependencies => [];
    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        await c.EnsureAsync<PaymDay>(x => x.PaymDayId == "FNV2-WEEK", new() { PaymDayId = "FNV2-WEEK", Description = "Every Thursday" }, ct);
        await c.EnsureAsync<PaymDayLine>(x => x.PaymDayId == "FNV2-WEEK",
            new() { PaymDayId = "FNV2-WEEK", WeekMonth = WeekMonth.Week, DayOfWeek = WeekDays.Thursday }, ct);
        await c.EnsureAsync<PaymDay>(x => x.PaymDayId == "FNV2-MONTH", new() { PaymDayId = "FNV2-MONTH", Description = "15th and last day of the month" }, ct);
        await c.EnsureAsync<PaymDayLine>(x => x.PaymDayId == "FNV2-MONTH" && x.DayOfMonth == 15,
            new() { PaymDayId = "FNV2-MONTH", WeekMonth = WeekMonth.Month, DayOfMonth = 15 }, ct);
        await c.EnsureAsync<PaymDayLine>(x => x.PaymDayId == "FNV2-MONTH" && x.DayOfMonth == 31,
            new() { PaymDayId = "FNV2-MONTH", WeekMonth = WeekMonth.Month, DayOfMonth = 31 }, ct);
    }
}
