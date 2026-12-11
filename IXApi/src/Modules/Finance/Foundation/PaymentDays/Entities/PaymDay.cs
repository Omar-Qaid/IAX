using System.ComponentModel.DataAnnotations;
using IAX.IXApi.Modules.Finance.Common;

namespace IAX.IXApi.Modules.Finance.Entities;

/// <summary>D365 PaymDay: a payment day the due date of payment terms is moved to.</summary>
public class PaymDay : Entity<long>
{
    [StringLength(FieldLengths.PaymDayId)] public string PaymDayId { get; set; } = string.Empty;
    [StringLength(FieldLengths.Description)] public string Description { get; set; } = string.Empty;
}
