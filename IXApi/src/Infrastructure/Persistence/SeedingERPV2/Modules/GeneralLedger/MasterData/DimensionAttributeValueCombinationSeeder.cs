using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;

/// <summary>The AP example's ledger dimensions, under the structure that owns its main accounts on this ledger.</summary>
public sealed class DimensionAttributeValueCombinationSeeder : IDataSeeder
{
    public string Id => "ERPV2.DimensionAttributeValueCombinationSeeder";
    public IReadOnlyCollection<string> Dependencies => ["ERPV2.MainAccountSeeder", "ERPV2.LedgerSeeder"];
    public Task SeedAsync(SeedContext c, CancellationToken ct) =>
        ExampleAccountStructure.EnsureAsync(c, "APV2", "AP example main accounts",
            "181001..181005;281001..281002;481001..481002;681001..681003",
            ["181001", "181002", "181003", "181004", "181005", "281001", "281002", "481001", "481002", "681001", "681002", "681003"], ct);
}
