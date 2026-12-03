using IAX.IXApi.Modules.Finance.Common.PartySettlement;
using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.Common.PartyAging;

/// <summary>Customer and vendor aging statistics. Read only, with the subledger's transaction inquiry permission.</summary>
[ApiController]
[Route("api/v1/party-aging")]
public sealed class PartyAgingController(IPartyAgingService service) : ControllerBase
{
    [HttpGet("customers/{accountNum}")]
    [DomainPermission("AccountsReceivable", "Transactions", "View")]
    public Task<IActionResult> Customer(string accountNum, [FromQuery] DateTime? asOfDate,
        [FromQuery] PartyAgingCriteria criteria, CancellationToken ct) =>
        Get(PartySettlementRole.Customer, accountNum, asOfDate, criteria, ct);

    [HttpGet("vendors/{accountNum}")]
    [DomainPermission("AccountsPayable", "Transactions", "View")]
    public Task<IActionResult> Vendor(string accountNum, [FromQuery] DateTime? asOfDate,
        [FromQuery] PartyAgingCriteria criteria, CancellationToken ct) =>
        Get(PartySettlementRole.Vendor, accountNum, asOfDate, criteria, ct);

    private async Task<IActionResult> Get(PartySettlementRole role, string accountNum, DateTime? asOfDate,
        PartyAgingCriteria criteria, CancellationToken ct)
    {
        var result = await service.GetAsync(role, accountNum, asOfDate ?? DateTime.Today, criteria, ct);
        return result == null
            ? NotFound(APIResponse<PartyAgingDto>.Fail($"Account '{accountNum}' was not found in the selected company."))
            : Ok(APIResponse<PartyAgingDto>.Ok(result));
    }
}
