using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.Common.PartyAssociation;

/// <summary>
/// Change party association for customers and vendors. Permissions follow the account's own
/// module (AccountsReceivable.Customers / AccountsPayable.Vendors), so each action declares its own.
/// </summary>
[ApiController]
[Route("api/v1/party-association")]
public sealed class PartyAssociationController : ControllerBase
{
    private readonly IPartyAssociationService _service;

    public PartyAssociationController(IPartyAssociationService service)
    {
        _service = service;
    }

    [HttpGet("customers/{accountNum}")]
    [DomainPermission("AccountsReceivable", "Customers", "View")]
    public Task<IActionResult> GetCustomer(string accountNum, CancellationToken ct) =>
        Get(PartyAssociationRole.Customer, accountNum, ct);

    [HttpGet("customers/parties")]
    [DomainPermission("AccountsReceivable", "Customers", "View")]
    public Task<IActionResult> CustomerParties(
        [FromQuery] string? search, [FromQuery] int pageNumber = 1, [FromQuery] int pageSize = 50,
        CancellationToken ct = default) =>
        Parties(PartyAssociationRole.Customer, search, pageNumber, pageSize, ct);

    [HttpPut("customers/{accountNum}")]
    [DomainPermission("AccountsReceivable", "Customers", "Edit")]
    public Task<IActionResult> ChangeCustomer(
        string accountNum, [FromBody] ChangePartyAssociationInput input, CancellationToken ct) =>
        Change(PartyAssociationRole.Customer, accountNum, input, ct);

    [HttpGet("vendors/{accountNum}")]
    [DomainPermission("AccountsPayable", "Vendors", "View")]
    public Task<IActionResult> GetVendor(string accountNum, CancellationToken ct) =>
        Get(PartyAssociationRole.Vendor, accountNum, ct);

    [HttpGet("vendors/parties")]
    [DomainPermission("AccountsPayable", "Vendors", "View")]
    public Task<IActionResult> VendorParties(
        [FromQuery] string? search, [FromQuery] int pageNumber = 1, [FromQuery] int pageSize = 50,
        CancellationToken ct = default) =>
        Parties(PartyAssociationRole.Vendor, search, pageNumber, pageSize, ct);

    [HttpPut("vendors/{accountNum}")]
    [DomainPermission("AccountsPayable", "Vendors", "Edit")]
    public Task<IActionResult> ChangeVendor(
        string accountNum, [FromBody] ChangePartyAssociationInput input, CancellationToken ct) =>
        Change(PartyAssociationRole.Vendor, accountNum, input, ct);

    private async Task<IActionResult> Get(PartyAssociationRole role, string accountNum, CancellationToken ct)
    {
        var association = await _service.GetAsync(role, accountNum, ct);
        return association == null
            ? NotFound(APIResponse<PartyAssociationDto>.Fail("The account was not found."))
            : Ok(APIResponse<PartyAssociationDto>.Ok(association));
    }

    private async Task<IActionResult> Parties(
        PartyAssociationRole role, string? search, int pageNumber, int pageSize, CancellationToken ct) =>
        Ok(APIResponse<PartyLookupPageDto>.Ok(await _service.SearchPartiesAsync(role, search, pageNumber, pageSize, ct)));

    private async Task<IActionResult> Change(
        PartyAssociationRole role, string accountNum, ChangePartyAssociationInput input, CancellationToken ct)
    {
        var result = await _service.ChangeAsync(role, accountNum, input, ct);
        return result.StatusCode switch
        {
            200 => Ok(APIResponse<PartyAssociationDto>.Ok(result.Data!, result.Message ?? string.Empty)),
            400 => BadRequest(APIResponse<PartyAssociationDto>.Fail(result.Message!)),
            404 => NotFound(APIResponse<PartyAssociationDto>.Fail(result.Message!)),
            409 => Conflict(APIResponse<PartyAssociationDto>.Fail(result.Message!)),
            _ => UnprocessableEntity(APIResponse<PartyAssociationDto>.Fail(result.Message ?? "Changing the party association failed.")),
        };
    }
}
