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

        /// <summary>D365 Currency revaluation accounts: one currency's gain and loss accounts.</summary>
        [HttpGet("currency-gain-loss-accounts/{currencyCode}")]
        public async Task<IActionResult> CurrencyGainLossAccounts(string currencyCode, CancellationToken ct)
        {
            var (items, error) = await service.GainLossAccountsAsync(ct, currencyCode);
            return items != null ? Ok(items) : UnprocessableEntity(new { error });
        }

        [HttpPut("currency-gain-loss-accounts/{currencyCode}")]
        [DomainPermission("GeneralLedger", "Ledger", "Edit")]
        public async Task<IActionResult> SaveCurrencyGainLossAccounts(
            string currencyCode, IReadOnlyList<LedgerGainLossAccountInputDto> input, CancellationToken ct)
        {
            var (items, error) = await service.SaveGainLossAccountsAsync(input, ct, currencyCode);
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
