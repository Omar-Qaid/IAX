using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace IAX.IXApi.Modules.Finance.Foundation.Markup;

/// <summary>
/// D365 charges groups: Accounts receivable &gt; Charges setup &gt; Customer charges groups,
/// Accounts payable &gt; Charges setup &gt; Vendor charges groups and Inventory management &gt;
/// Setup &gt; Charges &gt; Item charge groups. One table, told apart by ModuleType.
/// </summary>
[ApiController]
[Route("api/v1/MarkupGroup")]
[DomainPermission("GeneralLedger", "ChargesCodes")]
public sealed class MarkupGroupController : BaseController<MarkupGroup, MarkupGroupDto>
{
    public MarkupGroupController(IMarkupGroupService service, ILogger<MarkupGroupController> logger)
        : base(service, logger)
    {
    }
}
