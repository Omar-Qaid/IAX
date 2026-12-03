using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.CreditLimit;

/// <summary>
/// D365 credit check points: confirmation (3), packing slip (5) and invoice (7) of DocumentStatus,
/// matching where the basic credit limit check runs.
/// </summary>
public sealed class CredManStatusCheckSetupSeeder : IDataSeeder
{
    public string Id => "ERPV2.CreditLimit.CredManStatusCheckSetupSeeder";
    public IReadOnlyCollection<string> Dependencies => [];
    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        foreach (var status in new[] { 3, 5, 7 })
            await c.EnsureAsync<CredManStatusCheckSetup>(x => x.DocumentStatus == status, new() { DocumentStatus = status }, ct);
    }
}
