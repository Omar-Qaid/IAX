namespace IAX.IXApi.Modules.Finance.Tax;

public interface ITaxParametersService
{
    Task<(TaxParametersDto? Result, string? Error)> GetAsync(CancellationToken ct);
    Task<(TaxParametersDto? Result, string? Error)> UpdateAsync(TaxParametersDto input, CancellationToken ct);
}
