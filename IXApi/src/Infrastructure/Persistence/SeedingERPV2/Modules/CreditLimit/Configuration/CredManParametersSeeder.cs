using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.CreditLimit;

/// <summary>One credit management parameters row per company (Key 0). An existing row is kept.</summary>
public sealed class CredManParametersSeeder : IDataSeeder
{
    public string Id => "ERPV2.CreditLimit.CredManParametersSeeder";
    public IReadOnlyCollection<string> Dependencies => ["ERPV2.CredManReasonTableSeeder"];
    public async Task SeedAsync(SeedContext c, CancellationToken ct) =>
        await c.EnsureAsync<CredManParameters>(x => x.Key == 0,
            new() { Key = 0, ReleaseReasonReady = CredManReasonTableSeeder.Ready, ReleaseReasonCancel = CredManReasonTableSeeder.Cancel,
                ReleaseReasonOrderModified = CredManReasonTableSeeder.Modified }, ct, nameof(CredManParameters.Key));
}
