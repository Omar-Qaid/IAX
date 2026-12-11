namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

public interface ICreditLimitService
{
    Task<(CreditLimitParametersDto? Result, string? Error)> GetParametersAsync(CancellationToken ct);
    Task<(CreditLimitParametersDto? Result, string? Error)> UpdateParametersAsync(CreditLimitParametersDto input, CancellationToken ct);
    Task<(IReadOnlyList<CustomerCreditDto>? Result, string? Error)> CustomersAsync(CancellationToken ct);
    Task<IReadOnlyList<CreditHoldRow>> HoldsAsync(CancellationToken ct);
    Task<IReadOnlyList<CreditAdjustmentRow>> AdjustmentsAsync(CancellationToken ct);
    Task<IReadOnlyList<CreditAdjustmentLineRow>> AdjustmentLinesAsync(string journalId, CancellationToken ct);
    Task<IReadOnlyList<CreditGroupRow>> GroupsAsync(CancellationToken ct);
    Task<IReadOnlyList<CreditReasonRow>> ReasonsAsync(CancellationToken ct);
    Task<CreditManagementSettingsDto> CreditManagementSettingsAsync(CancellationToken ct);
}
