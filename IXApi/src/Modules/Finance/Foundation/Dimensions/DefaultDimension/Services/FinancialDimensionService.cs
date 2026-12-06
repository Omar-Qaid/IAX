using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.Foundation.Dimensions.DefaultDimension;

/// <summary>
/// Financial dimensions and their values. A value already used on a ledger account or a default
/// dimension keeps its code: renaming or deleting it would change what posted accounting refers to.
/// </summary>
public sealed class FinancialDimensionService(IUnitOfWork unitOfWork, ICurrentUserService currentUser)
    : IFinancialDimensionService
{
    /// <summary>D365 shows this in "Use values from" for a dimension whose values are entered by hand.</summary>
    private const string CustomDimensionTable = nameof(DimensionFinancialTag);

    private DbContext Db => unitOfWork.Context;

    public async Task<(IReadOnlyList<FinancialDimensionDto>? Items, string? Error)> ListAsync(CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var attributes = await Db.Set<DimensionAttribute>().AsNoTracking()
            .Where(x => x.DataAreaId == area).OrderBy(x => x.Name).ToListAsync(ct);
        var result = new List<FinancialDimensionDto>();
        foreach (var attribute in attributes) result.Add(await DescribeAsync(area, attribute, ct));
        return (result, null);
    }

    public async Task<(FinancialDimensionDto? Result, string? Error)> CreateAsync(FinancialDimensionInputDto input, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var error = await ValidateAsync(area, 0, input, ct);
        if (error != null) return (null, error);
        var attribute = new DimensionAttribute
        {
            DataAreaId = area, Name = input.Name.Trim(), ReportColumnName = (input.ReportColumnName ?? string.Empty).Trim(),
            Type = DimensionAttributeType.Custom, BackingEntityType = DimensionBackingEntityType.Custom,
            BackingEntityTableName = CustomDimensionTable,
            BackingEntityKeyFieldName = nameof(DimensionFinancialTag.RecId),
            BackingEntityValueFieldName = nameof(DimensionFinancialTag.Value),
            HashKey = Guid.NewGuid(), CopyValuesOnCreate = input.CopyValuesOnCreate ? NoYes.Yes : NoYes.No
        };
        Db.Add(attribute);
        await unitOfWork.CompleteAsync(ct);
        return (await DescribeAsync(area, attribute, ct), null);
    }

    public async Task<(FinancialDimensionDto? Result, string? Error)> UpdateAsync(long recId, FinancialDimensionInputDto input, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var attribute = await Db.Set<DimensionAttribute>().FirstOrDefaultAsync(x => x.DataAreaId == area && x.RecId == recId, ct);
        if (attribute == null) return (null, null);
        var error = await ValidateAsync(area, recId, input, ct);
        if (error != null) return (null, error);
        var name = input.Name.Trim();
        // Account structures, ledger accounts and default dimensions refer to the dimension by name.
        if (name != attribute.Name && await InUseAsync(area, attribute.RecId, ct))
            return (null, $"Financial dimension '{attribute.Name}' is in use and cannot be renamed.");
        attribute.Name = name;
        attribute.ReportColumnName = (input.ReportColumnName ?? string.Empty).Trim();
        attribute.CopyValuesOnCreate = input.CopyValuesOnCreate ? NoYes.Yes : NoYes.No;
        await unitOfWork.CompleteAsync(ct);
        return (await DescribeAsync(area, attribute, ct), null);
    }

    public async Task<(bool Deleted, string? Error)> DeleteAsync(long recId, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (false, "A company must be selected.");
        var attribute = await Db.Set<DimensionAttribute>().FirstOrDefaultAsync(x => x.DataAreaId == area && x.RecId == recId, ct);
        if (attribute == null) return (false, null);
        if (await InUseAsync(area, recId, ct)
            || await Db.Set<DimensionAttributeValue>().AnyAsync(x => x.DataAreaId == area && x.DimensionAttribute == recId, ct))
            return (false, $"Financial dimension '{attribute.Name}' has values or is used by an account structure or dimension set; it cannot be deleted.");
        Db.Remove(attribute);
        await unitOfWork.CompleteAsync(ct);
        return (true, null);
    }

    public async Task<(IReadOnlyList<FinancialDimensionValueDto>? Items, string? Error)> ValuesAsync(long recId, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        if (!await Db.Set<DimensionAttribute>().AnyAsync(x => x.DataAreaId == area && x.RecId == recId, ct))
            return (null, "The financial dimension was not found.");
        var rows = await (from value in Db.Set<DimensionAttributeValue>().AsNoTracking()
                          join tag in Db.Set<DimensionFinancialTag>().AsNoTracking()
                              on new { Id = value.EntityInstance, Dimension = value.DimensionAttribute }
                              equals new { Id = tag.RecId, Dimension = tag.FinancialTagCategory } into tags
                          from tag in tags.DefaultIfEmpty()
                          where value.DataAreaId == area && value.DimensionAttribute == recId
                          orderby value.DisplayValue
                          select new { value, Description = tag != null ? tag.Description : string.Empty })
            .ToListAsync(ct);
        return (rows.Select(x => ToDto(x.value, x.Description)).ToList(), null);
    }

    public async Task<(FinancialDimensionValueDto? Result, string? Error)> CreateValueAsync(long recId, FinancialDimensionValueInputDto input, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var attribute = await Db.Set<DimensionAttribute>().AsNoTracking().FirstOrDefaultAsync(x => x.DataAreaId == area && x.RecId == recId, ct);
        if (attribute == null) return (null, "The financial dimension was not found.");
        if (attribute.Type != DimensionAttributeType.Custom)
            return (null, $"Values of '{attribute.Name}' come from {attribute.BackingEntityTableName}; add them there.");
        var error = await ValidateValueAsync(area, recId, 0, input, ct);
        if (error != null) return (null, error);

        var code = input.DisplayValue.Trim();
        var tag = new DimensionFinancialTag
        {
            DataAreaId = area, Value = code, Description = (input.Description ?? string.Empty).Trim(),
            FinancialTagCategory = recId
        };
        Db.Add(tag);
        await Db.SaveChangesAsync(ct);
        var value = new DimensionAttributeValue
        {
            DataAreaId = area, DimensionAttribute = recId, DisplayValue = code, EntityInstance = tag.RecId,
            OriginalEntityInstance = tag.RecId, HashKey = Guid.NewGuid(), BackingRecordDataAreaId = area
        };
        Apply(value, input);
        Db.Add(value);
        await unitOfWork.CompleteAsync(ct);
        return (ToDto(value, tag.Description), null);
    }

    public async Task<(FinancialDimensionValueDto? Result, string? Error)> UpdateValueAsync(long valueRecId, FinancialDimensionValueInputDto input, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var value = await Db.Set<DimensionAttributeValue>().FirstOrDefaultAsync(x => x.DataAreaId == area && x.RecId == valueRecId, ct);
        if (value == null) return (null, null);
        var error = await ValidateValueAsync(area, value.DimensionAttribute, valueRecId, input, ct);
        if (error != null) return (null, error);
        var code = input.DisplayValue.Trim();
        if (code != value.DisplayValue && await ValueInUseAsync(area, valueRecId, ct))
            return (null, $"Dimension value '{value.DisplayValue}' is in use and cannot be renamed.");

        var tag = await Db.Set<DimensionFinancialTag>().FirstOrDefaultAsync(x =>
            x.DataAreaId == area && x.RecId == value.EntityInstance && x.FinancialTagCategory == value.DimensionAttribute, ct);
        if (tag != null)
        {
            tag.Value = code;
            tag.Description = (input.Description ?? string.Empty).Trim();
        }
        value.DisplayValue = code;
        Apply(value, input);
        await unitOfWork.CompleteAsync(ct);
        return (ToDto(value, tag?.Description ?? string.Empty), null);
    }

    public async Task<(bool Deleted, string? Error)> DeleteValueAsync(long valueRecId, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (false, "A company must be selected.");
        var value = await Db.Set<DimensionAttributeValue>().FirstOrDefaultAsync(x => x.DataAreaId == area && x.RecId == valueRecId, ct);
        if (value == null) return (false, null);
        if (await ValueInUseAsync(area, valueRecId, ct))
            return (false, $"Dimension value '{value.DisplayValue}' is used on a ledger account or default dimension and cannot be deleted. Suspend it instead.");
        var tag = await Db.Set<DimensionFinancialTag>().FirstOrDefaultAsync(x =>
            x.DataAreaId == area && x.RecId == value.EntityInstance && x.FinancialTagCategory == value.DimensionAttribute, ct);
        Db.Remove(value);
        if (tag != null) Db.Remove(tag);
        await unitOfWork.CompleteAsync(ct);
        return (true, null);
    }

    private async Task<string?> ValidateAsync(string area, long recId, FinancialDimensionInputDto input, CancellationToken ct)
    {
        var name = (input.Name ?? string.Empty).Trim();
        if (name.Length == 0) return "Dimension name is required.";
        if (name.Length > FieldLengths.Name) return $"Dimension name can be at most {FieldLengths.Name} characters.";
        if (!name.All(c => char.IsLetterOrDigit(c) || c == '_'))
            return "Dimension name can contain only letters, digits and underscores.";
        if (string.Equals(name, "MainAccount", StringComparison.OrdinalIgnoreCase))
            return "MainAccount is reserved for the main account segment.";
        if ((input.ReportColumnName ?? string.Empty).Trim().Length > FieldLengths.ReportColumnName)
            return $"Report column name can be at most {FieldLengths.ReportColumnName} characters.";
        if (await Db.Set<DimensionAttribute>().AnyAsync(x => x.DataAreaId == area && x.RecId != recId && x.Name == name, ct))
            return $"Financial dimension '{name}' already exists.";
        return null;
    }

    private async Task<string?> ValidateValueAsync(string area, long dimension, long recId, FinancialDimensionValueInputDto input, CancellationToken ct)
    {
        var code = (input.DisplayValue ?? string.Empty).Trim();
        if (code.Length == 0) return "Dimension value is required.";
        if (code.Length > FieldLengths.DisplayValue) return $"Dimension value can be at most {FieldLengths.DisplayValue} characters.";
        // The ledger account display value joins segments with '-'.
        if (code.Contains('-')) return "A dimension value cannot contain the segment separator '-'.";
        if ((input.Description ?? string.Empty).Trim().Length > FieldLengths.Description)
            return $"Description can be at most {FieldLengths.Description} characters.";
        if (input.ActiveFrom.HasValue && input.ActiveTo.HasValue && input.ActiveTo.Value.Date < input.ActiveFrom.Value.Date)
            return "Active to cannot precede active from.";
        if (await Db.Set<DimensionAttributeValue>().AnyAsync(x =>
                x.DataAreaId == area && x.DimensionAttribute == dimension && x.RecId != recId && x.DisplayValue == code, ct))
            return $"Dimension value '{code}' already exists.";
        return null;
    }

    private Task<bool> InUseAsync(string area, long recId, CancellationToken ct) =>
        Db.Set<DimensionHierarchyLevel>().AnyAsync(x => x.DataAreaId == area && x.DimensionAttribute == recId, ct);

    private async Task<bool> ValueInUseAsync(string area, long valueRecId, CancellationToken ct) =>
        await Db.Set<DimensionAttributeLevelValue>().AnyAsync(x => x.DataAreaId == area && x.DimensionAttributeValue == valueRecId, ct)
        || await Db.Set<DimensionAttributeValueSetItem>().AnyAsync(x => x.DataAreaId == area && x.DimensionAttributeValue == valueRecId, ct);

    private async Task<FinancialDimensionDto> DescribeAsync(string area, DimensionAttribute attribute, CancellationToken ct)
    {
        var custom = attribute.Type == DimensionAttributeType.Custom;
        var count = await Db.Set<DimensionAttributeValue>().CountAsync(x => x.DataAreaId == area && x.DimensionAttribute == attribute.RecId, ct);
        return new FinancialDimensionDto(attribute.RecId, attribute.Name, attribute.ReportColumnName, custom,
            custom ? string.Empty : attribute.BackingEntityTableName, attribute.CopyValuesOnCreate == NoYes.Yes,
            count, await InUseAsync(area, attribute.RecId, ct));
    }

    private static void Apply(DimensionAttributeValue value, FinancialDimensionValueInputDto input)
    {
        value.ActiveFrom = input.ActiveFrom?.Date ?? DateTime.MinValue;
        value.ActiveTo = input.ActiveTo?.Date ?? DateTime.MinValue;
        value.IsSuspended = input.IsSuspended ? NoYes.Yes : NoYes.No;
        value.IsBlockedForManualEntry = input.IsBlockedForManualEntry ? NoYes.Yes : NoYes.No;
        value.IsTotal = input.IsTotal ? NoYes.Yes : NoYes.No;
        value.GroupDimension = (input.GroupDimension ?? string.Empty).Trim();
    }

    private static DateTime? DateOrNull(DateTime value) => value.Year <= 1900 ? null : value;

    private static FinancialDimensionValueDto ToDto(DimensionAttributeValue value, string description) =>
        new(value.RecId, value.DimensionAttribute, value.DisplayValue, description,
            DateOrNull(value.ActiveFrom), DateOrNull(value.ActiveTo), value.IsSuspended == NoYes.Yes,
            value.IsBlockedForManualEntry == NoYes.Yes, value.IsTotal == NoYes.Yes, value.GroupDimension);
}
