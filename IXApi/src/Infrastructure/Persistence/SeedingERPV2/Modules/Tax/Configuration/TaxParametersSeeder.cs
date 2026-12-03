using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Tax;

/// <summary>
/// One D365 sales tax parameters row per company (Key 0) with the D365 defaults the engine
/// calculates: invoice date, per line, accounting currency, destination. An operator's later
/// choices are kept (the row is only created when missing).
/// </summary>
public sealed class TaxParametersSeeder : IDataSeeder
{
    public string Id => "ERPV2.Tax.TaxParametersSeeder";
    public IReadOnlyCollection<string> Dependencies => [];
    public async Task SeedAsync(SeedContext c, CancellationToken ct) =>
        await c.EnsureAsync<TaxParameters>(x => x.Key == 0, new() { Key = 0 }, ct);
}
