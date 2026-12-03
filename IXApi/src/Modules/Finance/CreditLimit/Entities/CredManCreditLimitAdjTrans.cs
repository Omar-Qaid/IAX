using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Domain.Entities;

namespace IAX.IXApi.Modules.Finance.Entities;

/// <summary>
/// D365 CredManCreditLimitAdjTrans: Credit limit adjustment journal lines.
/// Part of D365 Credit management (advanced); stored for parity, not read by the basic credit limit check.
/// </summary>
public class CredManCreditLimitAdjTrans : Entity<long>
{
    [StringLength(10)]
    public string CreditLimitId { get; set; } = string.Empty;

    [Column(TypeName = "decimal(32, 6)")]
    public decimal CreditMax { get; set; }

    [Column(TypeName = "decimal(32, 6)")]
    public decimal CreditMaxNew { get; set; }

    [StringLength(20)]
    public string CustAccount { get; set; } = string.Empty;

    public DateTime ExpiryDate { get; set; }

    public DateTime FromDate { get; set; }

    [StringLength(100)]
    public string JournalId { get; set; } = string.Empty;

    [Column(TypeName = "decimal(32, 16)")]
    public decimal LineNum { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int Status { get; set; }

    public long CreditLimitAdvanced { get; set; }

    [Column(TypeName = "decimal(32, 6)")]
    public decimal CustCreditMaxAltNew { get; set; }
}
