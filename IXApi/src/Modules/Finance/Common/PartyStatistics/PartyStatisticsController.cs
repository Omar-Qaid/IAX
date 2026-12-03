using IAX.IXApi.Modules.Finance.Common.PartySettlement;
using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.Common.PartyStatistics;

/// <summary>Customer and vendor Statistics. Read only, with the subledger's transaction inquiry permission.</summary>
[ApiController]
[Route("api/v1/party-statistics")]
public sealed class PartyStatisticsController(IPartyStatisticsService service) : ControllerBase
{
    [HttpGet("customers/{accountNum}")]
    [DomainPermission("AccountsReceivable", "Transactions", "View")]
    public Task<IActionResult> Customer(string accountNum, CancellationToken ct) =>
        Get(PartySettlementRole.Customer, accountNum, ct);

    [HttpGet("vendors/{accountNum}")]
    [DomainPermission("AccountsPayable", "Transactions", "View")]
    public Task<IActionResult> Vendor(string accountNum, CancellationToken ct) =>
        Get(PartySettlementRole.Vendor, accountNum, ct);

    private async Task<IActionResult> Get(PartySettlementRole role, string accountNum, CancellationToken ct)
    {
        var result = await service.GetAsync(role, accountNum, DateTime.Today, ct);
        return result == null
            ? NotFound(APIResponse<PartyStatisticsDto>.Fail($"Account '{accountNum}' was not found in the selected company."))
            : Ok(APIResponse<PartyStatisticsDto>.Ok(result));
    }
}
