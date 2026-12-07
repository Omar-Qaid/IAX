using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Foundation.Dimensions.AccountStructure;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.Foundation.Dimensions.LedgerDimension;

/// <summary>
/// Financial dimension sets are stored the way D365 stores them: a DimensionHierarchy of the Focus
/// type whose DimensionHierarchyLevel rows hold the dimensions in order, the main account being the
/// level without a dimension attribute. Precalculated focus balances are not kept.
/// </summary>
public sealed class FinancialDimensionSetService(IUnitOfWork unitOfWork, ICurrentUserService currentUser)
    : IFinancialDimensionSetService
{
    private const string MainAccount = AccountStructureBuilder.MainAccountSegment;
    private DbContext Db => unitOfWork.Context;

    public async Task<(IReadOnlyList<FinancialDimensionSetDto>? Items, string? Error)> ListAsync(CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var sets = await Db.Set<DimensionHierarchy>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.StructureType == DimensionHierarchyStructureType.Focus)
            .OrderBy(x => x.Name).ToListAsync(ct);
        var names = await AttributeNamesAsync(area, ct);
        var ids = sets.Select(x => x.RecId).ToList();
        var levels = await Db.Set<DimensionHierarchyLevel>().AsNoTracking()
            .Where(x => x.DataAreaId == area && ids.Contains(x.DimensionHierarchy)).ToListAsync(ct);
        return (sets.Select(set => Describe(set, levels.Where(x => x.DimensionHierarchy == set.RecId), names)).ToList(), null);
    }

    public async Task<(FinancialDimensionSetDto? Result, string? Error)> CreateAsync(FinancialDimensionSetInputDto input, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var (attributes, error) = await ValidateAsync(area, 0, input, ct);
        if (attributes == null) return (null, error);
        var set = new DimensionHierarchy
        {
            DataAreaId = area, Name = input.Name.Trim(), Description = Description(input),
            StructureType = DimensionHierarchyStructureType.Focus, FocusState = DimensionHierarchyFocusState.Focus,
            HashKey = Guid.NewGuid()
        };
        Db.Add(set);
        await Db.SaveChangesAsync(ct);
        AddLevels(area, set.RecId, attributes);
        await unitOfWork.CompleteAsync(ct);
        return (await DescribeAsync(area, set, ct), null);
    }

    public async Task<(FinancialDimensionSetDto? Result, string? Error)> UpdateAsync(long recId, FinancialDimensionSetInputDto input, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var set = await FindAsync(area, recId, ct);
        if (set == null) return (null, null);
        var (attributes, error) = await ValidateAsync(area, recId, input, ct);
        if (attributes == null) return (null, error);
        set.Name = input.Name.Trim();
        set.Description = Description(input);
        // Levels are replaced as a whole: the unique level positions would collide with a partial reorder.
        Db.RemoveRange(await Db.Set<DimensionHierarchyLevel>()
            .Where(x => x.DataAreaId == area && x.DimensionHierarchy == recId).ToListAsync(ct));
        await Db.SaveChangesAsync(ct);
        AddLevels(area, recId, attributes);
        await unitOfWork.CompleteAsync(ct);
        return (await DescribeAsync(area, set, ct), null);
    }

    public async Task<(bool Deleted, string? Error)> DeleteAsync(long recId, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (false, "A company must be selected.");
        var set = await FindAsync(area, recId, ct);
        if (set == null) return (false, null);
        Db.RemoveRange(await Db.Set<DimensionHierarchyLevel>()
            .Where(x => x.DataAreaId == area && x.DimensionHierarchy == recId).ToListAsync(ct));
        Db.Remove(set);
        await unitOfWork.CompleteAsync(ct);
        return (true, null);
    }

    private Task<DimensionHierarchy?> FindAsync(string area, long recId, CancellationToken ct) =>
        Db.Set<DimensionHierarchy>().FirstOrDefaultAsync(x => x.DataAreaId == area && x.RecId == recId
            && x.StructureType == DimensionHierarchyStructureType.Focus, ct);

    /// <summary>The set's dimensions as attribute ids in order; null stands for the main account.</summary>
    private async Task<(List<long?>? Attributes, string? Error)> ValidateAsync(string area, long recId,
        FinancialDimensionSetInputDto input, CancellationToken ct)
    {
        var name = (input.Name ?? string.Empty).Trim();
        if (name.Length == 0) return (null, "Financial dimension set is required.");
        if (name.Length > FieldLengths.Name) return (null, $"Financial dimension set can be at most {FieldLengths.Name} characters.");
        if ((input.Description ?? string.Empty).Trim().Length > FieldLengths.Description)
            return (null, $"Name can be at most {FieldLengths.Description} characters.");
        if (await Db.Set<DimensionHierarchy>().AnyAsync(x => x.DataAreaId == area && x.RecId != recId && x.Name == name, ct))
            return (null, $"'{name}' is already used by a dimension set or an account structure.");
        var dimensions = (input.Dimensions ?? []).Select(x => (x ?? string.Empty).Trim()).ToList();
        if (dimensions.Count == 0) return (null, "Select at least one financial dimension.");
        if (dimensions.Distinct(StringComparer.OrdinalIgnoreCase).Count() != dimensions.Count)
            return (null, "A financial dimension can be selected once.");
        var ids = await Db.Set<DimensionAttribute>().AsNoTracking().Where(x => x.DataAreaId == area)
            .ToDictionaryAsync(x => x.Name, x => x.RecId, StringComparer.OrdinalIgnoreCase, ct);
        var result = new List<long?>();
        foreach (var dimension in dimensions)
        {
            if (string.Equals(dimension, MainAccount, StringComparison.OrdinalIgnoreCase)) result.Add(null);
            else if (ids.TryGetValue(dimension, out var id)) result.Add(id);
            else return (null, $"Financial dimension '{dimension}' does not exist.");
        }
        return (result, null);
    }

    private void AddLevels(string area, long set, IReadOnlyList<long?> attributes)
    {
        for (var i = 0; i < attributes.Count; i++)
            Db.Add(new DimensionHierarchyLevel
            {
                DataAreaId = area, DimensionHierarchy = set, DimensionAttribute = attributes[i], Level = i + 1
            });
    }

    private async Task<FinancialDimensionSetDto> DescribeAsync(string area, DimensionHierarchy set, CancellationToken ct)
    {
        var levels = await Db.Set<DimensionHierarchyLevel>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.DimensionHierarchy == set.RecId).ToListAsync(ct);
        return Describe(set, levels, await AttributeNamesAsync(area, ct));
    }

    private Task<Dictionary<long, string>> AttributeNamesAsync(string area, CancellationToken ct) =>
        Db.Set<DimensionAttribute>().AsNoTracking().Where(x => x.DataAreaId == area)
            .ToDictionaryAsync(x => x.RecId, x => x.Name, ct);

    private static FinancialDimensionSetDto Describe(DimensionHierarchy set, IEnumerable<DimensionHierarchyLevel> levels,
        IReadOnlyDictionary<long, string> names) =>
        new(set.RecId, set.Name, set.Description, levels.OrderBy(x => x.Level)
            .Select(x => x.DimensionAttribute is long id and > 0 ? names.GetValueOrDefault(id, string.Empty) : MainAccount)
            .ToList());

    private static string Description(FinancialDimensionSetInputDto input) =>
        string.IsNullOrWhiteSpace(input.Description) ? input.Name.Trim() : input.Description.Trim();
}
