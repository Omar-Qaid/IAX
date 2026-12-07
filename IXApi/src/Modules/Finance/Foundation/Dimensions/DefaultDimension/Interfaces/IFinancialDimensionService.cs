namespace IAX.IXApi.Modules.Finance.Foundation.Dimensions.DefaultDimension;

/// <summary>
/// D365 General ledger > Chart of accounts > Dimensions > Financial dimensions, and the Financial
/// dimension values page of one dimension. Values of a custom dimension are entered here; values
/// of a dimension backed by another table come from that table.
/// </summary>
public interface IFinancialDimensionService
{
    Task<(IReadOnlyList<FinancialDimensionDto>? Items, string? Error)> ListAsync(CancellationToken ct);
    Task<(FinancialDimensionDto? Result, string? Error)> CreateAsync(FinancialDimensionInputDto input, CancellationToken ct);
    Task<(FinancialDimensionDto? Result, string? Error)> UpdateAsync(long recId, FinancialDimensionInputDto input, CancellationToken ct);
    Task<(bool Deleted, string? Error)> DeleteAsync(long recId, CancellationToken ct);

    Task<(IReadOnlyList<FinancialDimensionValueDto>? Items, string? Error)> ValuesAsync(long recId, CancellationToken ct);
    Task<(FinancialDimensionValueDto? Result, string? Error)> CreateValueAsync(long recId, FinancialDimensionValueInputDto input, CancellationToken ct);
    Task<(FinancialDimensionValueDto? Result, string? Error)> UpdateValueAsync(long valueRecId, FinancialDimensionValueInputDto input, CancellationToken ct);
    Task<(bool Deleted, string? Error)> DeleteValueAsync(long valueRecId, CancellationToken ct);
}
