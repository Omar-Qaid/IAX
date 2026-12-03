using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Domain.Entities;

namespace IAX.IXApi.Modules.Finance.Entities;

/// <summary>
/// D365 CredManReasonTable: Credit management release / hold reason codes.
/// Part of D365 Credit management (advanced); stored for parity, not read by the basic credit limit check.
/// </summary>
public class CredManReasonTable : Entity<long>
{
    /// <summary>D365 enum (stored as its number).</summary>
    public int Type { get; set; }

    [StringLength(10)]
    public string ReasonId { get; set; } = string.Empty;

    [StringLength(60)]
    public new string Description { get; set; } = string.Empty;
}
