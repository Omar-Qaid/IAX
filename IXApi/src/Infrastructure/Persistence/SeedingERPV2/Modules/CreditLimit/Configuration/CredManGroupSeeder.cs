using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.CreditLimit;

/// <summary>An example credit management group (customers sharing one credit limit).</summary>
public sealed class CredManGroupSeeder : IDataSeeder
{
    public string Id => "ERPV2.CreditLimit.CredManGroupSeeder";
    public IReadOnlyCollection<string> Dependencies => [];
    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        foreach (var (id, name) in new[] {
            ("CLV2", "Credit limit example group"),
            ("CLV2-LOCAL", "Local customer credit group"),
            ("CLV2-USD", "Foreign currency customer credit group") })
            await c.EnsureAsync<CredManGroup>(x => x.GroupId == id, new() { GroupId = id, Name = name }, ct);
    }
}
