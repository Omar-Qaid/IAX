using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Foundation.Dimensions.AccountStructure;
using IAX.IXApi.Modules.Finance.Foundation.Dimensions.LedgerDimension;
using IAX.IXApi.Modules.Finance.AccountsPayable;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;

/// <summary>
/// The account structure an example module's main accounts resolve under. A main account value may belong to
/// only one active structure on a ledger, so when the baseline profile has already assigned its BS and PL
/// structures (which span every main account range) the example reuses them instead of defining an overlapping
/// structure the ledger would refuse. Only a company without the baseline gets the example's own structure.
/// </summary>
public static class ExampleAccountStructure
{
    public static async Task<bool> BaselineAssignedAsync(SeedContext c, CancellationToken ct)
    {
        var ledger = await InstallationLedger.ResolveAsync(c, ct);
        var baseline = await c.Rows<DimensionHierarchy>()
            .Where(x => (x.Name == "BS" || x.Name == "PL") && !x.IsDeleted && x.IsDraft == NoYes.No)
            .Select(x => x.RecId).ToListAsync(ct);
        return baseline.Count > 0
            && await c.Rows<LedgerStructure>().AnyAsync(x => x.Ledger == ledger.RecId && baseline.Contains(x.DimensionHierarchy), ct);
    }

    /// <summary>Ensures the accounts' ledger dimensions and returns each main account's combination RecId.</summary>
    public static async Task<IReadOnlyDictionary<string, long>> EnsureAsync(SeedContext c, string name, string description, string criteria,
        IReadOnlyCollection<string> codes, CancellationToken ct)
    {
        var chart = await InstallationLedger.ChartAsync(c, ct);
        var accounts = await c.Rows<MainAccount>()
            .Where(x => x.LedgerChartOfAccounts == chart.RecId && codes.Contains(x.MainAccountId) && !x.IsDeleted).ToListAsync(ct);

        if (await BaselineAssignedAsync(c, ct))
        {
            var resolved = new Dictionary<string, long>(StringComparer.Ordinal);
            foreach (var account in accounts)
                resolved[account.MainAccountId] = (await BaselineLedgerDimension.ResolveAsync(c, account, ct)).RecId;
            return resolved;
        }

        var builder = new AccountStructureBuilder(c.Db);
        var structure = await c.Rows<DimensionHierarchy>().SingleOrDefaultAsync(x => x.Name == name, ct);
        if (structure == null)
        {
            var (defined, error) = await builder.DefineAsync(c.Company, new AccountStructureCreateDto(name, description,
                [new AccountStructureSegmentDto(AccountStructureBuilder.MainAccountSegment, criteria)]), ct);
            if (defined == null || error != null) throw new InvalidOperationException(error);
            var (activated, activationError) = await builder.ActivateAsync(c.Company, name, ct);
            if (activated == null || activationError != null) throw new InvalidOperationException(activationError);
            structure = activated;
        }
        if (structure.IsDeleted || structure.IsDraft == NoYes.Yes) throw new InvalidOperationException($"{name} structure is unavailable.");
        var (_, assignmentError) = await builder.AssignToLedgerAsync(c.Company, structure.Name, ct);
        if (assignmentError != null) throw new InvalidOperationException(assignmentError);
        var combinations = new Dictionary<string, long>(StringComparer.Ordinal);
        foreach (var account in accounts)
        {
            var combination = await new LedgerDimensionResolver(c.Db).ResolveAsync(c.Company, account, [], structure.RecId, ct);
            if (combination.MainAccount != account.RecId || combination.AccountStructure != structure.RecId || combination.IsDeleted || !combination.IsActive)
                throw new InvalidOperationException($"{name} example combination conflicts.");
            combinations[account.MainAccountId] = combination.RecId;
        }
        return combinations;
    }

    /// <summary>The active structure assigned to the company's ledger that owns the example's accounts.</summary>
    public static async Task<DimensionHierarchy> OwnerAsync(SeedContext c, string name, string anyCode, CancellationToken ct)
    {
        if (!await BaselineAssignedAsync(c, ct)) return await c.RequireAsync<DimensionHierarchy>(x => x.Name == name, ct);
        var combination = await c.Rows<DimensionAttributeValueCombination>()
            .FirstAsync(x => x.MainAccountValue == anyCode && !x.IsDeleted, ct);
        return await c.RequireAsync<DimensionHierarchy>(x => x.RecId == combination.AccountStructure, ct);
    }
}
