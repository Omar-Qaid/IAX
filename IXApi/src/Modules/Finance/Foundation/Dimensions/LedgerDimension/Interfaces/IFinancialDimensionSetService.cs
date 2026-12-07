namespace IAX.IXApi.Modules.Finance.Foundation.Dimensions.LedgerDimension;

/// <summary>Financial dimension sets: DimensionHierarchy rows of type Focus with their ordered levels.</summary>
public interface IFinancialDimensionSetService
{
    Task<(IReadOnlyList<FinancialDimensionSetDto>? Items, string? Error)> ListAsync(CancellationToken ct);
    Task<(FinancialDimensionSetDto? Result, string? Error)> CreateAsync(FinancialDimensionSetInputDto input, CancellationToken ct);
    Task<(FinancialDimensionSetDto? Result, string? Error)> UpdateAsync(long recId, FinancialDimensionSetInputDto input, CancellationToken ct);
    Task<(bool Deleted, string? Error)> DeleteAsync(long recId, CancellationToken ct);
}
