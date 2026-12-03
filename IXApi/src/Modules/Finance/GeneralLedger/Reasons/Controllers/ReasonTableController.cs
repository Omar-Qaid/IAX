using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.Reasons;

/// <summary>D365 financial reason codes (General ledger &gt; Setup &gt; Financial reasons).</summary>
[ApiController]
[Route("api/v1/[controller]")]
[DomainPermission("GeneralLedger", "Journals")]
public class ReasonTableController : BaseController<ReasonTable, ReasonTableDto>
{
    public ReasonTableController(IReasonTableService service, ILogger<ReasonTableController> logger)
        : base(service, logger)
    {
    }
}
