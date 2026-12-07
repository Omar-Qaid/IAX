using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable.SalesOrder;

/// <summary>D365 Backorder lines inquiry. Read only.</summary>
[ApiController]
[Route("api/v1/SalesLineBackOrder")]
[DomainPermission("AccountsReceivable", "SalesOrders", "View")]
public sealed class SalesLineBackOrderController(ISalesLineBackOrderService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<APIResponse<IReadOnlyList<SalesLineBackOrderRow>>>> Get(
        [FromQuery] DateTime? backorderDate, [FromQuery] string? custAccount, CancellationToken ct = default)
    {
        var (rows, error) = await service.GetAsync(backorderDate ?? DateTime.Today, custAccount, ct);
        return rows != null
            ? Ok(APIResponse<IReadOnlyList<SalesLineBackOrderRow>>.Ok(rows))
            : UnprocessableEntity(APIResponse<IReadOnlyList<SalesLineBackOrderRow>>.Fail(error!));
    }
}
