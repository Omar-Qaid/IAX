using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Mapster;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.LedgerJournalTable
{
    [ApiController]
    [Route("api/v1/[controller]")]
    [DomainPermission("GeneralLedger", "Journals")]
    public class LedgerJournalTableController : BaseController<IAX.IXApi.Modules.Finance.Entities.LedgerJournalTable, LedgerJournalTableDto>
    {
        private const string JournalNotFound = "Journal not found";

        private readonly ILedgerJournalTableService _journalService;
        private readonly ILedgerJournalReversalService _reversalService;

        /// <summary>The journals of one journal type (current company), e.g. 1 = customer payments.</summary>
        [HttpGet("by-type/{journalType:int}")]
        public async Task<IActionResult> GetByType(int journalType, CancellationToken ct)
        {
            var type = (IAX.IXApi.Modules.Finance.Common.LedgerJournalType)journalType;
            var rows = await _service.FindAsync(x => x.JournalType == type, cancellationToken: ct);
            return Ok(APIResponse<List<LedgerJournalTableDto>>.Ok(rows.Adapt<List<LedgerJournalTableDto>>()));
        }

        [HttpGet("offset-accounts")]
        public async Task<IActionResult> OffsetAccounts(CancellationToken ct) =>
            Ok(APIResponse<object>.Ok(await _journalService.OffsetAccountsAsync(ct)));

        [HttpGet("{recId:long}/setup-check")]
        public async Task<IActionResult> CheckSetup(long recId, CancellationToken ct) =>
            this.EnvelopeOrNotFound(
                await _journalService.CheckSetupAsync(recId, ct), error: null, JournalNotFound);

        [HttpGet("{recId:long}/voucher-balance-check")]
        public async Task<IActionResult> CheckVoucherBalances(long recId, CancellationToken ct)
        {
            var errors = await _journalService.CheckVoucherBalancesAsync(recId, ct);
            return this.EnvelopeOrNotFound(
                errors == null
                    ? null
                    : new
                    {
                        errors,
                        balanced = errors.Count == 0,
                        scope = "Transaction-currency arithmetic only; not posting validation or approval."
                    },
                error: null,
                JournalNotFound);
        }

        /// <summary>The static checks, combined. Reads only and authorizes nothing.</summary>
        [HttpGet("{recId:long}/validate")]
        public async Task<IActionResult> Validate(long recId, CancellationToken ct) =>
            this.EnvelopeOrNotFound(
                await _journalService.ValidateAsync(recId, ct), error: null, JournalNotFound);

        /// <summary>
        /// Runs the posting path and rolls it back, reporting what would post or why it is refused.
        /// A POST because it opens a transaction and takes the posting lock, not because it writes:
        /// nothing survives the call.
        /// </summary>
        [HttpPost("{recId:long}/simulate")]
        public async Task<IActionResult> Simulate(long recId, CancellationToken ct)
        {
            var (result, error) = await _journalService.SimulateAsync(recId, ct);
            return this.EnvelopeOrNotFound(result, error, JournalNotFound);
        }

        [HttpPost("{recId:long}/post")]
        [DomainPermission("GeneralLedger", "Journals", "Edit")]
        public async Task<IActionResult> Post(long recId, CancellationToken ct)
        {
            var (result, error) = await _journalService.PostAsync(recId, ct);
            return this.EnvelopeOrNotFound(result, error, JournalNotFound);
        }

        [HttpPost("{recId:long}/reverse")]
        [DomainPermission("GeneralLedger", "Journals", "Edit")]
        public async Task<IActionResult> Reverse(long recId, [FromQuery] DateTime? reversalDate, CancellationToken ct)
        {
            var (result, error) = await _reversalService.ReverseAsync(recId, reversalDate, ct);
            return this.EnvelopeOrNotFound(result, error, JournalNotFound);
        }

        /// <summary>D365 Voucher transactions &gt; Reverse transactions: what would be reversed.</summary>
        [HttpGet("vouchers/reversal-preview")]
        [DomainPermission("GeneralLedger", "Journals", "Edit")]
        public async Task<IActionResult> VoucherReversalPreview([FromQuery] string voucher, [FromQuery] DateTime transDate, CancellationToken ct) =>
            Ok(APIResponse<LedgerVoucherReversalPreviewDto>.Ok(
                await _reversalService.PreviewVoucherReversalAsync(voucher, transDate, ct)));

        /// <summary>D365 Voucher transactions &gt; Reverse transactions: reverses one posted voucher.</summary>
        [HttpPost("vouchers/reverse")]
        [DomainPermission("GeneralLedger", "Journals", "Edit")]
        public async Task<IActionResult> ReverseVoucher([FromBody] LedgerVoucherReversalRequest request, CancellationToken ct)
        {
            var (result, error) = await _reversalService.ReverseVoucherAsync(request, ct);
            return this.EnvelopeOrRefuse(result, error);
        }

        public LedgerJournalTableController(
            ILedgerJournalTableService service,
            ILedgerJournalReversalService reversalService,
            ILogger<LedgerJournalTableController>? logger = null)
            : base(service, logger ?? NullLogger<LedgerJournalTableController>.Instance)
        {
            _journalService = service;
            _reversalService = reversalService;
        }
    }
}
