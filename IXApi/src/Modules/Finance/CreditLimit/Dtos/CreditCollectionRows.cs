namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

public sealed record CreditHoldRow(long RecId, string CredManId, int Active, DateTime ReviewDate,
    string SalesId, decimal SalesTotal, int DocumentStatus, DateTime DeliveryDate, string PaymentTerm,
    string CustAccount, string CustomerName, string CredManGroupId, int CredManReason);
public sealed record CreditAdjustmentRow(long RecId, string JournalId, int AdjustmentType, string Description, int Posted, int Status);
public sealed record CreditAdjustmentLineRow(long RecId, string JournalId, decimal LineNum, string CustAccount,
    string CustomerName, string CreditLimitId, decimal CreditMax, decimal CreditMaxNew, DateTime ExpiryDate);
public sealed record CreditGroupRow(long RecId, string GroupId, string Name);
public sealed record CreditReasonRow(long RecId, int Type, string ReasonId, string Description);

/// <summary>D365 Credit management settings (CredManParameters, CredManStatusCheckSetup): outside basic scope,
/// read only. The basic credit limit check does not read them.</summary>
public sealed record CreditManagementSettingsDto(
    int AllowEditSalesOrder, string ReleaseReasonCancel, int CheckPaymTermIncrease, int CheckCashDiscIncrease,
    string ReleaseReasonOrderModified, int CheckCreditLimitWithPostLoadValidation, int AllowBlankCreditLimitExpiryDate,
    int SkipCreditCheckWhenReducingPackingSlip, int SkipCreditCheckWhenCancelingPackingSlip, int PreventQtyPickAndReleaseToWhs,
    int DeleteBlockedLoadLines, string ReleaseReasonReady,
    int DaySalesOutstanding1, int DaySalesOutstanding2, int AvgBalOneMonth, int AvgBalTwoMonths,
    int AvgCreditLimitPercentMonths, int AvgExposurePercentMonths,
    long CreditLimitExchRateType, int CreditLimitAllowManualEditing, int CredManBypassInventoryReservations,
    int RestrictViewToOriginatingCompany, IReadOnlyList<CreditCheckpointRow> Checkpoints);
public sealed record CreditCheckpointRow(int DocumentStatus, int Proforma, int GraceDays);
