using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace IAX.IXApi.Modules.Finance.Foundation.PaymentDays;

/// <summary>D365 Accounts receivable &gt; Payments setup &gt; Payment days.</summary>
[ApiController]
[Route("api/v1/[controller]")]
[DomainPermission("AccountsReceivable", "PaymTerm")]
public class PaymDayController : BaseController<PaymDay, PaymDayDto>
{
    public PaymDayController(IPaymDayService service, ILogger<PaymDayController> logger) : base(service, logger)
    {
    }
}

[ApiController]
[Route("api/v1/[controller]")]
[DomainPermission("AccountsReceivable", "PaymTerm")]
public class PaymDayLineController : BaseController<PaymDayLine, PaymDayLineDto>
{
    public PaymDayLineController(IPaymDayLineService service, ILogger<PaymDayLineController> logger) : base(service, logger)
    {
    }
}
