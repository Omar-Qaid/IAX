using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;

/// <summary>
/// The ledger's own exchange gain and loss accounts: where a revaluation posts when no account is set for
/// the specific currency. <c>CurrencyLedgerGainLossAccountSeeder</c> owns the per-currency override, so this
/// seeds the ledger-wide default it falls back to, on the same two accounts.
/// </summary>
public sealed class LedgerGainLossAccountSeeder : IDataSeeder
{
    public string Id => "ERPV2.LedgerGainLossAccountSeeder";

    public IReadOnlyCollection<string> Dependencies =>
        ["ERPV2.DimensionAttributeValueCombinationSeeder", "ERPV2.LedgerSeeder"];

    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        var ledger = await InstallationLedger.ResolveAsync(c, ct);
        foreach (var (type, code) in new[]
        {
            (CurrencyGainLossAccountType.RealizedGain, GeneralLedgerSeedExample.RealizedExchangeGain),
            (CurrencyGainLossAccountType.RealizedLoss, GeneralLedgerSeedExample.RealizedExchangeLoss),
        })
        {
            var account = await c.RequireAsync<MainAccount>(
                x => x.MainAccountId == code && x.LedgerChartOfAccounts == ledger.ChartOfAccounts, ct);
            var dimension = await c.RequireAsync<DimensionAttributeValueCombination>(x => x.MainAccount == account.RecId, ct);
            await c.EnsureAsync<LedgerGainLossAccount>(
                x => x.Ledger == ledger.RecId && x.AccountType == type,
                new() { Ledger = ledger.RecId, AccountType = type, LedgerDimension = dimension.RecId }, ct);
        }
    }
}

/// <summary>
/// The general ledger parameters record, one per company. The parameters service creates it on first
/// access, so this only makes an initialized company carry it from the start; an operator's own choices
/// are never reset, because only the single-record key is converged.
/// </summary>
public sealed class LedgerParametersSeeder : IDataSeeder
{
    public string Id => "ERPV2.LedgerParametersSeeder";
    public IReadOnlyCollection<string> Dependencies => ["ERPV2.LedgerSeeder"];

    public Task SeedAsync(SeedContext c, CancellationToken ct) =>
        c.EnsureAsync<LedgerParameters>(x => x.Key_ == 0,
            new()
            {
                // Check voucher stays off: the journal posting paths refuse to post while it is on, because they
                // do not apply that control yet. Seeding it on would leave a new company unable to post.
                Key_ = 0, CheckContinuous = NoYes.No, CheckVoucher = NoYes.No,
                AllowMultipleTransactionsWithinOneVoucher = NoYes.Yes
            }, ct, nameof(LedgerParameters.Key_));
}
