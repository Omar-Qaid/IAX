using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.Tax;

/// <summary>
/// Posted sales tax inquiry (D365 TaxTrans). It is opened from a posted voucher, so it carries the
/// same permission as the Voucher transactions inquiry rather than the sales tax setup permissions.
/// </summary>
[ApiController]
[Route("api/v1/tax/transactions")]
[DomainPermission("GeneralLedger", "JournalEntries")]
public sealed class TaxTransInquiryController(ITaxTransInquiryService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<APIResponse<IReadOnlyList<TaxTransInquiryRowDto>>>> Get(
        [FromQuery] string? voucher, [FromQuery] DateTime? transDate, [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate, CancellationToken ct = default)
    {
        var (rows, error) = await service.GetAsync(voucher, transDate, fromDate, toDate, ct);
        return rows != null
            ? Ok(APIResponse<IReadOnlyList<TaxTransInquiryRowDto>>.Ok(rows))
            : UnprocessableEntity(APIResponse<IReadOnlyList<TaxTransInquiryRowDto>>.Fail(error!));
    }
}
