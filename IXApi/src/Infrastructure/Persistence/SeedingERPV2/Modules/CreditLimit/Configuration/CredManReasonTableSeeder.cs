using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.CreditLimit;

/// <summary>Credit hold release reasons the parameters refer to.</summary>
public sealed class CredManReasonTableSeeder : IDataSeeder
{
    public const string Ready = "CLV2-READY";
    public const string Cancel = "CLV2-CANCL";
    public const string Modified = "CLV2-MODIF";
    public string Id => "ERPV2.CredManReasonTableSeeder";
    public IReadOnlyCollection<string> Dependencies => [];
    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        foreach (var (id, description) in new[] { (Ready, "Ready for release"), (Cancel, "Order cancelled"), (Modified, "Order modified") })
            await c.EnsureAsync<CredManReasonTable>(x => x.ReasonId == id, new() { ReasonId = id, Description = description }, ct);
    }
}
