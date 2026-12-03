using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Domain.Entities;

namespace IAX.IXApi.Modules.Finance.Entities;

/// <summary>
/// D365 CredManStatusCheckSetup: Credit management checkpoints: which document status runs the credit check.
/// Part of D365 Credit management (advanced); stored for parity, not read by the basic credit limit check.
/// </summary>
public class CredManStatusCheckSetup : Entity<long>
{
    /// <summary>D365 enum DocumentStatus (stored as its number).</summary>
    public int DocumentStatus { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int HoldType { get; set; }

    /// <summary>D365 enum (stored as its number).</summary>
    public int Proforma { get; set; }

    public int GraceDays { get; set; }
}
