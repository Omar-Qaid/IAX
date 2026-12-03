using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Domain.Entities;

namespace IAX.IXApi.Modules.Finance.Entities;

/// <summary>
/// D365 CredManBlockReason: The reasons a credit hold was raised (lines of CredManTable).
/// Part of D365 Credit management (advanced); stored for parity, not read by the basic credit limit check.
/// </summary>
public class CredManBlockReason : Entity<long>
{
    /// <summary>D365 enum (stored as its number).</summary>
    public int Active { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int Reason { get; set; }

    public long CredManTable { get; set; }
}
