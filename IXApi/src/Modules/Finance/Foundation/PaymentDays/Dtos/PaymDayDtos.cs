using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Contracts;

namespace IAX.IXApi.Modules.Finance.Foundation.PaymentDays;

public class PaymDayDto : EntityDto<long>
{
    public string PaymDayId { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
}

public class PaymDayLineDto : EntityDto<long>
{
    public string PaymDayId { get; set; } = string.Empty;
    public WeekMonth WeekMonth { get; set; }
    public WeekDays DayOfWeek { get; set; }
    public int DayOfMonth { get; set; }
}
