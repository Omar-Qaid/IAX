using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Modules.Finance.Foundation.PaymentDays;

public interface IPaymDayService : IBaseService<PaymDay>
{
}

public interface IPaymDayLineService : IBaseService<PaymDayLine>
{
}
