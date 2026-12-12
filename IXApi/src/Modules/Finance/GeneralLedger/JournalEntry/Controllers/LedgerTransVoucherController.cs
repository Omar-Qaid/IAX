using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.JournalEntry
{
    /// <summary>Voucher transactions inquiry over posted accounting. Read only.</summary>
    [ApiController]
    [Route("api/v1/LedgerTransVoucher")]
    [DomainPermission("GeneralLedger", "JournalEntries")]
    public sealed class LedgerTransVoucherController(ILedgerTransVoucherService service) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<APIResponse<IReadOnlyList<LedgerTransVoucherRow>>>> Get(
            [FromQuery] string? voucher, [FromQuery] DateTime? fromDate, [FromQuery] DateTime? toDate,
            [FromQuery] string? mainAccount = null, [FromQuery] string? journalNumber = null,
            CancellationToken ct = default)
        {
            var (rows, error) = await service.GetAsync(voucher, mainAccount, fromDate, toDate, ct, journalNumber);
            return rows != null
                ? Ok(APIResponse<IReadOnlyList<LedgerTransVoucherRow>>.Ok(rows))
                : UnprocessableEntity(APIResponse<IReadOnlyList<LedgerTransVoucherRow>>.Fail(error!));
        }

        /// <summary>D365 Reversed tracing: both sides of the reversal the voucher took part in.</summary>
        [HttpGet("reversed-tracing")]
        public async Task<ActionResult<APIResponse<IReadOnlyList<ReversedTracingRow>>>> GetReversedTracing(
            [FromQuery] string voucher, [FromQuery] DateTime? transDate, CancellationToken ct = default)
        {
            var (rows, error) = await service.GetReversedTracingAsync(voucher, transDate, ct);
            return rows != null
                ? Ok(APIResponse<IReadOnlyList<ReversedTracingRow>>.Ok(rows))
                : UnprocessableEntity(APIResponse<IReadOnlyList<ReversedTracingRow>>.Fail(error!));
        }
    }
}
