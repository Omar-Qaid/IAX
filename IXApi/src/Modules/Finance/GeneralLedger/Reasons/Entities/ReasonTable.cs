using System.ComponentModel.DataAnnotations;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Domain.Entities;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.Reasons;

/// <summary>
/// D365 ReasonTable: financial reason codes, and the areas (Ledger, Customer, Vendor, Bank, Asset)
/// each code may be used for. Localization and subscription billing flags are not stored.
/// </summary>
public class ReasonTable : Entity<long>
{
    [StringLength(10)]
    public string Reason { get; set; } = string.Empty;
    [StringLength(60)]
    public string Description { get; set; } = string.Empty;
    public NoYes Ledger { get; set; }
    public NoYes Cust { get; set; }
    public NoYes Vend { get; set; }
    public NoYes Bank { get; set; }
    /// <summary>Fixed assets are outside basic scope; stored for D365 parity, not used.</summary>
    public NoYes Asset { get; set; }
}
