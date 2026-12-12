namespace IAX.IXApi.Modules.Finance.Inventory;

/// <summary>
/// One row of the D365 Settlements inquiry (InventSettlement): how much of an inventory
/// transaction an inventory close or recalculation settled, and the cost adjustment it posted.
/// </summary>
public sealed class InventSettlementInquiryDto
{
    public long RecId { get; init; }
    public long TransRecId { get; init; }
    public string ItemId { get; init; } = string.Empty;
    public string ItemGroupId { get; init; } = string.Empty;
    public string InventTransId { get; init; } = string.Empty;
    public string SettleTransId { get; init; } = string.Empty;
    public string Reference { get; init; } = string.Empty;
    public string ReferenceNumber { get; init; } = string.Empty;
    public DateTime TransDate { get; init; }
    public string Voucher { get; init; } = string.Empty;
    public decimal QtySettled { get; init; }
    public decimal CostAmountSettled { get; init; }
    public decimal CostAmountAdjustment { get; init; }
    public string SettleType { get; init; } = string.Empty;
    public string SettleModel { get; init; } = string.Empty;
    public long BalanceSheetLedgerDimension { get; init; }
    public long OperationsLedgerDimension { get; init; }
    public bool Posted { get; init; }
    public bool Cancelled { get; init; }
}
