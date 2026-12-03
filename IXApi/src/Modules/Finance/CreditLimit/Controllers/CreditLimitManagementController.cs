using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

/// <summary>Credit limit management: parameters and customer credit positions.</summary>
[ApiController]
[Route("api/v1/CreditLimitManagement")]
[DomainPermission("AccountsReceivable", "CustParameters")]
public sealed class CreditLimitManagementController(ICreditLimitManagementService service) : ControllerBase
{
    [HttpGet("parameters")]
    public async Task<IActionResult> GetParameters(CancellationToken ct)
    {
        var (result, error) = await service.GetParametersAsync(ct);
        return result != null ? Ok(result) : UnprocessableEntity(new { error });
    }

    [HttpPut("parameters")]
    [DomainPermission("AccountsReceivable", "CustParameters", "Edit")]
    public async Task<IActionResult> UpdateParameters(CreditLimitParametersDto input, CancellationToken ct)
    {
        var (result, error) = await service.UpdateParametersAsync(input, ct);
        return result != null ? Ok(result) : UnprocessableEntity(new { error });
    }

    [HttpGet("customers")]
    public async Task<IActionResult> Customers(CancellationToken ct)
    {
        var (result, error) = await service.CustomersAsync(ct);
        return result != null ? Ok(result) : UnprocessableEntity(new { error });
    }
}
