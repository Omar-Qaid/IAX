using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

/// <summary>Credit limit management: parameters and customer credit positions.</summary>
[ApiController]
[Route("api/v1/CreditLimitManagement")]
[DomainPermission("AccountsReceivable", "CustParameters")]
public sealed class CreditLimitController(ICreditLimitService service) : ControllerBase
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
    /// <summary>D365 credit management settings outside basic scope: read only, no write endpoint.</summary>
    [HttpGet("credit-management")]
    public async Task<IActionResult> CreditManagement(CancellationToken ct) => Ok(await service.CreditManagementSettingsAsync(ct));

    [HttpGet("holds")]
    public async Task<IActionResult> Holds(CancellationToken ct) => Ok(await service.HoldsAsync(ct));

    [HttpGet("adjustments")]
    public async Task<IActionResult> Adjustments(CancellationToken ct) => Ok(await service.AdjustmentsAsync(ct));

    [HttpGet("adjustments/{journalId}/lines")]
    public async Task<IActionResult> AdjustmentLines(string journalId, CancellationToken ct) => Ok(await service.AdjustmentLinesAsync(journalId, ct));

    [HttpGet("groups")]
    public async Task<IActionResult> Groups(CancellationToken ct) => Ok(await service.GroupsAsync(ct));

    [HttpGet("reasons")]
    public async Task<IActionResult> Reasons(CancellationToken ct) => Ok(await service.ReasonsAsync(ct));
}
