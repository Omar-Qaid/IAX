using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Domain.Entities;

namespace IAX.IXApi.Modules.Finance.Entities;

/// <summary>
/// D365 CredManParameters: Credit management parameters (one row per company).
/// Part of D365 Credit management (advanced); stored for parity, not read by the basic credit limit check.
/// </summary>
public class CredManParameters : Entity<long>
{
    /// <summary>D365 enum (stored as its number).</summary>
    public int AllowBlankCreditLimitExpiryDate { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int AllowConfirmation { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int AllowEditSalesOrder { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int AutoPost { get; set; }

    public int AvgCreditLimitPercentMonths { get; set; }

    public int AvgExposurePercentMonths { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int BlockingCalcBase { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int CheckAtPickingList { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int CheckCashDiscIncrease { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int CheckPaymTermIncrease { get; set; }

    [StringLength(100)]
    public string CODPaymTerm { get; set; } = string.Empty;

    public long CreditLimitExchRateType { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int CrossCompanyCreditCheck { get; set; }

    public int DaySalesOutstanding1 { get; set; }

    public int DaySalesOutstanding2 { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int DeleteBlockedLoadLines { get; set; }

    [Column(TypeName = "decimal(32, 6)")]
    public decimal ExcludeAccountLessThan { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int ExcludeCreditBalance { get; set; }

    [Column(TypeName = "decimal(32, 6)")]
    public decimal ExcludeOverdueLessThan { get; set; }

    [Column(TypeName = "decimal(32, 6)")]
    public decimal ExcludeSalesOrderLessThan { get; set; }

    public long MarginCategoryHierarchyId { get; set; }

    public DateTime PeriodFrom { get; set; }

    [StringLength(10)]
    public string PeriodId { get; set; } = string.Empty;

    public DateTime PeriodTo { get; set; }

    [StringLength(10)]
    public string ReleaseReasonCancel { get; set; } = string.Empty;

    [StringLength(10)]
    public string ReleaseReasonOrderModified { get; set; } = string.Empty;

    [StringLength(10)]
    public string ReleaseReasonReady { get; set; } = string.Empty;

    /// <summary>D365 enum (stored as its number).</summary>
    public int SkipCreditCheck { get; set; }

    [StringLength(150)]
    public string TargetAgeing { get; set; } = string.Empty;

    /// <summary>D365 enum (stored as its number).</summary>
    public int TargetDateTransactionDueDate { get; set; }

    public int Key { get; set; }

    public int AvgBalOneMonth { get; set; }

    public int AvgBalTwoMonths { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int CreditLimitAllowManualEditing { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int CredManBypassInventoryReservations { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int SkipCreditCheckWhenCancelingPackingSlip { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int CheckCreditLimitWithPostLoadValidation { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int RestrictViewToOriginatingCompany { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int SkipCreditCheckWhenReducingPackingSlip { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int PreventQtyPickAndReleaseToWhs { get; set; }
}
