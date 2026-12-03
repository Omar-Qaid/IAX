using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Domain.Entities;

namespace IAX.IXApi.Modules.Finance.Entities;

/// <summary>
/// D365 CredManGroup: Credit management groups (customers sharing one credit limit).
/// Part of D365 Credit management (advanced); stored for parity, not read by the basic credit limit check.
/// </summary>
public class CredManGroup : Entity<long>
{
    [StringLength(60)]
    public new string Name { get; set; } = string.Empty;

    [StringLength(10)]
    public string GroupId { get; set; } = string.Empty;
}
