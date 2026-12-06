using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.Ledger
{
    /// <summary>The Ledger form's currency revaluation accounts and its Recalculate ledger periods action.</summary>
    [ApiController]
    [Route("api/v1/LedgerSetup")]
    [DomainPermission("GeneralLedger", "Ledger")]
    public sealed class LedgerSetupController(ILedgerSetupService service) : ControllerBase
    {
        [HttpGet("gain-loss-accounts")]
        public async Task<IActionResult> GainLossAccounts(CancellationToken ct)
        {
            var (items, error) = await service.GainLossAccountsAsync(ct);
            return items != null ? Ok(items) : UnprocessableEntity(new { error });
        }

        [HttpPut("gain-loss-accounts")]
        [DomainPermission("GeneralLedger", "Ledger", "Edit")]
        public async Task<IActionResult> SaveGainLossAccounts(
            IReadOnlyList<LedgerGainLossAccountInputDto> input, CancellationToken ct)
        {
            var (items, error) = await service.SaveGainLossAccountsAsync(input, ct);
            return items != null ? Ok(items) : UnprocessableEntity(new { error });
        }

        [HttpPost("recalculate-periods")]
        [DomainPermission("GeneralLedger", "Ledger", "Edit")]
        public async Task<IActionResult> RecalculatePeriods(CancellationToken ct)
        {
            var (result, error) = await service.RecalculatePeriodsAsync(ct);
            return result != null ? Ok(result) : UnprocessableEntity(new { error });
        }
    }
}
