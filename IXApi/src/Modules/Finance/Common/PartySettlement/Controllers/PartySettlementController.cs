using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.Common.PartySettlement;

/// <summary>
/// Read-only settlement inquiries shared by customers and vendors: Settlement history, View
/// settlements and the list behind Undo settlement. Reversing a settlement stays on the existing
/// <c>customer-settlements/{voucher}/reverse</c> and <c>vendor-settlements/{voucher}/reverse</c>
/// endpoints. Permissions follow the subledger's own transaction inquiry.
/// </summary>
[ApiController]
[Route("api/v1/party-settlements")]
public sealed class PartySettlementController : ControllerBase
{
    private readonly IPartySettlementReadService _service;

    public PartySettlementController(IPartySettlementReadService service)
    {
        _service = service;
    }

    [HttpGet("customers/{accountNum}")]
    [DomainPermission("AccountsReceivable", "Transactions", "View")]
    public Task<IActionResult> CustomerSettlements(
        string accountNum, [FromQuery] long? transRecId, [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate, [FromQuery] bool reversibleOnly = false, CancellationToken ct = default) =>
        Settlements(PartySettlementRole.Customer, accountNum, new(transRecId, fromDate, toDate, reversibleOnly), ct);

    [HttpGet("customers/{accountNum}/transactions/{transRecId:long}")]
    [DomainPermission("AccountsReceivable", "Transactions", "View")]
    public Task<IActionResult> CustomerSettledTransactions(string accountNum, long transRecId, CancellationToken ct) =>
        SettledTransactions(PartySettlementRole.Customer, accountNum, transRecId, ct);

    [HttpGet("vendors/{accountNum}")]
    [DomainPermission("AccountsPayable", "Transactions", "View")]
    public Task<IActionResult> VendorSettlements(
        string accountNum, [FromQuery] long? transRecId, [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate, [FromQuery] bool reversibleOnly = false, CancellationToken ct = default) =>
        Settlements(PartySettlementRole.Vendor, accountNum, new(transRecId, fromDate, toDate, reversibleOnly), ct);

    [HttpGet("vendors/{accountNum}/transactions/{transRecId:long}")]
    [DomainPermission("AccountsPayable", "Transactions", "View")]
    public Task<IActionResult> VendorSettledTransactions(string accountNum, long transRecId, CancellationToken ct) =>
        SettledTransactions(PartySettlementRole.Vendor, accountNum, transRecId, ct);

    private async Task<IActionResult> Settlements(
        PartySettlementRole role, string accountNum, PartySettlementQuery query, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(accountNum))
            return BadRequest(APIResponse<IReadOnlyList<PartySettlementRowDto>>.Fail("An account number is required."));
        if (query.FromDate.HasValue && query.ToDate.HasValue && query.FromDate.Value.Date > query.ToDate.Value.Date)
            return BadRequest(APIResponse<IReadOnlyList<PartySettlementRowDto>>.Fail("The from date must not be after the to date."));
        return Ok(APIResponse<IReadOnlyList<PartySettlementRowDto>>.Ok(
            await _service.GetSettlementsAsync(role, accountNum, query, ct)));
    }

    private async Task<IActionResult> SettledTransactions(
        PartySettlementRole role, string accountNum, long transRecId, CancellationToken ct)
    {
        var rows = await _service.GetSettledTransactionsAsync(role, accountNum, transRecId, ct);
        return rows == null
            ? NotFound(APIResponse<IReadOnlyList<PartySettledTransactionDto>>.Fail(
                "The transaction was not found for this account in the selected company."))
            : Ok(APIResponse<IReadOnlyList<PartySettledTransactionDto>>.Ok(rows));
    }
}
