using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Modules.Finance.Foundation.PaymentDays;

public class PaymDayService : BaseService<PaymDay>, IPaymDayService
{
    public PaymDayService(IUnitOfWork unitOfWork, ICurrentUserService currentUser) : base(unitOfWork, currentUser)
    {
    }
}

public class PaymDayLineService : BaseService<PaymDayLine>, IPaymDayLineService
{
    public PaymDayLineService(IUnitOfWork unitOfWork, ICurrentUserService currentUser) : base(unitOfWork, currentUser)
    {
    }
}
