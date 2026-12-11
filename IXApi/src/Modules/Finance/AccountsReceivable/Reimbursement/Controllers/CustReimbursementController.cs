using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;
using IAX.IXApi.Api.Controllers;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable.Reimbursement;

/// <summary>D365 Accounts receivable &gt; Periodic tasks &gt; Reimbursement.</summary>
[ApiController]
[Route("api/v1/CustReimbursement")]
[DomainPermission("AccountsReceivable", "CustomerPayments", "Create")]
public sealed class CustReimbursementController(ICustReimbursementService service) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Run(CustReimbursementRequestDto input, CancellationToken ct)
    {
        var (result, error) = await service.RunAsync(input, ct);
        return this.OkOrRefuse(result, error);
    }
}
