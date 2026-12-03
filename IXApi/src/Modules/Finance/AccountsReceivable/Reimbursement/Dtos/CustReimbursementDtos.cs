namespace IAX.IXApi.Modules.Finance.AccountsReceivable.Reimbursement;

/// <summary>
/// D365 Accounts receivable &gt; Periodic tasks &gt; Reimbursement. Records to include: a customer
/// account and/or a customer group (both empty = every customer).
/// </summary>
public sealed record CustReimbursementRequestDto(
    bool SummarizeCustomer,
    bool IncludeCustomersWithDebit,
    string? CustAccount,
    string? CustGroup,
    string JournalName,
    DateTime? TransDate,
    string RequestId);

/// <summary>One customer's outcome: reimbursed (with its journal) or skipped (with the reason).</summary>
public sealed record CustReimbursementLineDto(
    string CustAccount,
    string VendAccount,
    decimal Amount,
    string? JournalNum,
    string? Voucher,
    string? SkippedReason);

public sealed record CustReimbursementResultDto(IReadOnlyList<CustReimbursementLineDto> Customers, decimal TotalReimbursed);
