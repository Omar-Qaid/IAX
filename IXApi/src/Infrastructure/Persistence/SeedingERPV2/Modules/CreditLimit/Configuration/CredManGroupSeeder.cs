using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.CreditLimit;

/// <summary>An example credit management group (customers sharing one credit limit).</summary>
public sealed class CredManGroupSeeder : IDataSeeder
{
    public string Id => "ERPV2.CreditLimit.CredManGroupSeeder";
    public IReadOnlyCollection<string> Dependencies => [];
    public async Task SeedAsync(SeedContext c, CancellationToken ct) =>
        await c.EnsureAsync<CredManGroup>(x => x.GroupId == "CLV2", new() { GroupId = "CLV2", Name = "Credit limit example group" }, ct);
}
