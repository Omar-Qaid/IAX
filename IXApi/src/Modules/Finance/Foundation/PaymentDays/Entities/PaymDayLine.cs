using System.ComponentModel.DataAnnotations;
using IAX.IXApi.Modules.Finance.Common;

namespace IAX.IXApi.Modules.Finance.Entities;

/// <summary>D365 PaymDayLine: a weekday (Week) or a day of the month (Month) on which payment falls.</summary>
public class PaymDayLine : Entity<long>
{
    [StringLength(FieldLengths.PaymDayId)] public string PaymDayId { get; set; } = string.Empty;
    public WeekMonth WeekMonth { get; set; }
    public WeekDays DayOfWeek { get; set; }
    public int DayOfMonth { get; set; }
}
