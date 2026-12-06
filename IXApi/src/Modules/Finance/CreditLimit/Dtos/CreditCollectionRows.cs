namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

public sealed record CreditHoldRow(long RecId, string CredManId, int Active, DateTime ReviewDate,
    string SalesId, decimal SalesTotal, int DocumentStatus, DateTime DeliveryDate, string PaymentTerm,
    string CustAccount, string CustomerName, string CredManGroupId, int CredManReason);
public sealed record CreditAdjustmentRow(long RecId, string JournalId, int AdjustmentType, string Description, int Posted, int Status);
public sealed record CreditAdjustmentLineRow(long RecId, string JournalId, decimal LineNum, string CustAccount,
    string CustomerName, string CreditLimitId, decimal CreditMax, decimal CreditMaxNew, DateTime ExpiryDate);
public sealed record CreditGroupRow(long RecId, string GroupId, string Name);
public sealed record CreditReasonRow(long RecId, int Type, string ReasonId, string Description);
