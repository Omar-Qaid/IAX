using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Domain.Entities;

namespace IAX.IXApi.Modules.Finance.Entities;

/// <summary>
/// D365 CredManCreditLimitAdjTable: Credit limit adjustment journal header.
/// Part of D365 Credit management (advanced); stored for parity, not read by the basic credit limit check.
/// </summary>
public class CredManCreditLimitAdjTable : Entity<long>
{
    [StringLength(60)]
    public new string Description { get; set; } = string.Empty;

    [StringLength(100)]
    public string JournalId { get; set; } = string.Empty;

    /// <summary>D365 enum (stored as its number).</summary>
    public int Posted { get; set; }

    public DateTime PostedDate { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int Status { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int AdjustmentType { get; set; }
}
