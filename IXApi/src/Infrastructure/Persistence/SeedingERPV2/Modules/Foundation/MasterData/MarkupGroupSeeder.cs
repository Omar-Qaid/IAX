using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Foundation;

/// <summary>D365 charges groups: one customer, one vendor and one item group, not assigned to any account.</summary>
public sealed class MarkupGroupSeeder : IDataSeeder
{
    public string Id => "ERPV2.Foundation.MarkupGroupSeeder";
    public IReadOnlyCollection<string> Dependencies => [];
    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        foreach (var (module, text) in new[] { (MarkupModuleType.Customer, "Customer charges"), (MarkupModuleType.Vendor, "Vendor charges"), (MarkupModuleType.Inventory, "Item charges") })
            await c.EnsureAsync<MarkupGroup>(x => x.ModuleType == module && x.GroupId == "FNV2",
                new() { ModuleType = module, GroupId = "FNV2", Txt = text }, ct);
    }
}
