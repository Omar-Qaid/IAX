namespace IAX.IXApi.Modules.Finance.Foundation.Dimensions.LedgerDimension;

/// <summary>
/// A financial dimension set (D365 DimensionFocus page): an ordered list of dimensions that
/// balances are summarized by. "MainAccount" names the main account in the list.
/// </summary>
public sealed record FinancialDimensionSetDto(
    long RecId,
    string Name,
    string Description,
    IReadOnlyList<string> Dimensions);

public sealed record FinancialDimensionSetInputDto(
    string Name,
    string? Description,
    IReadOnlyList<string> Dimensions);
