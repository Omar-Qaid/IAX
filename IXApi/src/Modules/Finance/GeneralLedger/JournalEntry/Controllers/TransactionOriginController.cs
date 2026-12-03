using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.JournalEntry
{
    /// <summary>Transaction origin of a posted voucher. Read only, with the voucher inquiry's permission.</summary>
    [ApiController]
    [Route("api/v1/LedgerTransVoucher/origin")]
    [DomainPermission("GeneralLedger", "JournalEntries")]
    public sealed class TransactionOriginController(ITransactionOriginService service) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<APIResponse<IReadOnlyList<TransactionOriginRow>>>> Get(
            [FromQuery] string voucher, [FromQuery] DateTime? transDate, CancellationToken ct = default)
        {
            var (rows, error) = await service.GetAsync(voucher, transDate, ct);
            return rows != null
                ? Ok(APIResponse<IReadOnlyList<TransactionOriginRow>>.Ok(rows))
                : UnprocessableEntity(APIResponse<IReadOnlyList<TransactionOriginRow>>.Fail(error!));
        }
    }
}
