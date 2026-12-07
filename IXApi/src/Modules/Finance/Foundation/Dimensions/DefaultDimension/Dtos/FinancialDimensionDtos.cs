namespace IAX.IXApi.Modules.Finance.Foundation.Dimensions.DefaultDimension;

/// <summary>
/// One financial dimension (DimensionAttribute) as the Financial dimensions page shows it.
/// UseValuesFrom is blank for a custom dimension and otherwise names the backing table.
/// </summary>
public sealed record FinancialDimensionDto(
    long RecId,
    string Name,
    string ReportColumnName,
    bool IsCustom,
    string UseValuesFrom,
    bool CopyValuesOnCreate,
    int ValueCount,
    bool InUse);

/// <summary>A dimension to create or update. A new dimension is always a custom dimension.</summary>
public sealed record FinancialDimensionInputDto(
    string Name,
    string? ReportColumnName,
    bool CopyValuesOnCreate);

/// <summary>A value of a financial dimension (DimensionAttributeValue), with its description.</summary>
public sealed record FinancialDimensionValueDto(
    long RecId,
    long DimensionAttribute,
    string DisplayValue,
    string Description,
    DateTime? ActiveFrom,
    DateTime? ActiveTo,
    bool IsSuspended,
    bool IsBlockedForManualEntry,
    bool IsTotal,
    string GroupDimension);

public sealed record FinancialDimensionValueInputDto(
    string DisplayValue,
    string? Description,
    DateTime? ActiveFrom,
    DateTime? ActiveTo,
    bool IsSuspended,
    bool IsBlockedForManualEntry,
    bool IsTotal,
    string? GroupDimension);
