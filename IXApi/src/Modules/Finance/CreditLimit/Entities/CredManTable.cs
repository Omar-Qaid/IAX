using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Domain.Entities;

namespace IAX.IXApi.Modules.Finance.Entities;

/// <summary>
/// D365 CredManTable: Credit management hold list: a sales order on credit hold.
/// Part of D365 Credit management (advanced); stored for parity, not read by the basic credit limit check.
/// </summary>
public class CredManTable : Entity<long>
{
    /// <summary>D365 enum (stored as its number).</summary>
    public int Active { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int AmountChanged { get; set; }

    [StringLength(4)]
    public string Company { get; set; } = string.Empty;

    [StringLength(20)]
    public string CustAccount { get; set; } = string.Empty;

    public DateTime DeliveryDate { get; set; }

    /// <summary>D365 enum DocumentStatus (stored as its number).</summary>
    public int DocumentStatus { get; set; }

    [StringLength(10)]
    public string FreightZone { get; set; } = string.Empty;

    /// <summary>D365 enum (stored as its number).</summary>
    public int HoldType { get; set; }

    public string? Notes { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int Rejected { get; set; }

    [StringLength(20)]
    public string ReleasedBy { get; set; } = string.Empty;

    public DateTime ReleasedDateTime { get; set; }

    public int ReleasedDateTimeTzId { get; set; }

    [StringLength(10)]
    public string ReleaseReasonId { get; set; } = string.Empty;

    public DateTime ReviewDate { get; set; }

    public DateTime SalesCreatedDateTime { get; set; }

    public int SalesCreatedDateTimeTzId { get; set; }

    [StringLength(100)]
    public string SalesId { get; set; } = string.Empty;

    [StringLength(10)]
    public string SalesPoolId { get; set; } = string.Empty;

    [Column(TypeName = "decimal(32, 6)")]
    public decimal SalesTotal { get; set; }

    [StringLength(100)]
    public string TableRefId { get; set; } = string.Empty;

    [StringLength(20)]
    public string WHSLoadId { get; set; } = string.Empty;

    [StringLength(4)]
    public string WHSLoadIdDataArea { get; set; } = string.Empty;

    public long WorkerSalesResponsible { get; set; }

    public long WorkerSalesTaker { get; set; }

    [StringLength(10)]
    public string CredManGroupId { get; set; } = string.Empty;

    [StringLength(100)]
    public string CredManId { get; set; } = string.Empty;

    public CredManReason CredManReason { get; set; }

    public DateTime SalesDeadLine { get; set; }

    public long BlockedReason { get; set; }

    [StringLength(100)]
    public string SalesParmId { get; set; } = string.Empty;

    [StringLength(100)]
    public string PaymentTerm { get; set; } = string.Empty;

    /// <summary>D365 enum (stored as its number).</summary>
    public int Status { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int Proforma { get; set; }
}
