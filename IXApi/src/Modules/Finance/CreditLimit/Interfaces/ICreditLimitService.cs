namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

public interface ICreditLimitService
{
    Task<(CreditLimitParametersDto? Result, string? Error)> GetParametersAsync(CancellationToken ct);
    Task<(CreditLimitParametersDto? Result, string? Error)> UpdateParametersAsync(CreditLimitParametersDto input, CancellationToken ct);
    Task<(IReadOnlyList<CustomerCreditDto>? Result, string? Error)> CustomersAsync(CancellationToken ct);
}
