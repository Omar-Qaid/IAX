namespace IAX.IXApi.Modules.Finance.AccountsReceivable.Reimbursement;

public interface ICustReimbursementService
{
    Task<(CustReimbursementResultDto? Result, string? Error)> RunAsync(CustReimbursementRequestDto input, CancellationToken ct);
}
