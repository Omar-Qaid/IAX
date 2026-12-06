using IAX.IXApi.Modules.Finance.Common.PartySettlement;
using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.Common.PartyTransOpen;

/// <summary>Open transactions of a posted customer or vendor transaction, and their due date.</summary>
[ApiController]
[Route("api/v1/party-open-transactions")]
public sealed class PartyTransOpenController(IPartyTransOpenService service) : ControllerBase
{
    [HttpGet("customers/{transRecId:long}")]
    [DomainPermission("AccountsReceivable", "Transactions", "View")]
    public Task<IActionResult> Customer(long transRecId, CancellationToken ct) =>
        Get(PartySettlementRole.Customer, transRecId, ct);

    [HttpPut("customers/open/{openRecId:long}")]
    [DomainPermission("AccountsReceivable", "Transactions", "Edit")]
    public Task<IActionResult> UpdateCustomer(long openRecId, PartyTransOpenUpdateDto update, CancellationToken ct) =>
        Update(PartySettlementRole.Customer, openRecId, update, ct);

    [HttpGet("vendors/{transRecId:long}")]
    [DomainPermission("AccountsPayable", "Transactions", "View")]
    public Task<IActionResult> Vendor(long transRecId, CancellationToken ct) =>
        Get(PartySettlementRole.Vendor, transRecId, ct);

    [HttpPut("vendors/open/{openRecId:long}")]
    [DomainPermission("AccountsPayable", "Transactions", "Edit")]
    public Task<IActionResult> UpdateVendor(long openRecId, PartyTransOpenUpdateDto update, CancellationToken ct) =>
        Update(PartySettlementRole.Vendor, openRecId, update, ct);

    private async Task<IActionResult> Get(PartySettlementRole role, long transRecId, CancellationToken ct)
    {
        var rows = await service.GetAsync(role, transRecId, ct);
        return rows == null
            ? NotFound(APIResponse<IReadOnlyList<PartyTransOpenRowDto>>.Fail("The transaction was not found in the selected company."))
            : Ok(APIResponse<IReadOnlyList<PartyTransOpenRowDto>>.Ok(rows));
    }

    private async Task<IActionResult> Update(PartySettlementRole role, long openRecId, PartyTransOpenUpdateDto update,
        CancellationToken ct)
    {
        try
        {
            var row = await service.UpdateAsync(role, openRecId, update, ct);
            return row == null
                ? NotFound(APIResponse<PartyTransOpenRowDto>.Fail("The open transaction was not found in the selected company."))
                : Ok(APIResponse<PartyTransOpenRowDto>.Ok(row));
        }
        catch (InvalidOperationException error)
        {
            return BadRequest(APIResponse<PartyTransOpenRowDto>.Fail(error.Message));
        }
    }
}
