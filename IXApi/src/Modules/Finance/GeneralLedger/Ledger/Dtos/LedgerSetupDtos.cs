using IAX.IXApi.Modules.Finance.Common;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.Ledger;

/// <summary>
/// One row of the ledger's "Accounts for currency revaluation" grid (LedgerGainLossAccount):
/// the posting type and the main account it posts to.
/// </summary>
public sealed record LedgerGainLossAccountDto(
    CurrencyGainLossAccountType AccountType,
    string MainAccountId,
    string Name,
    long LedgerDimension);

/// <summary>The four accounts to save; a blank main account clears that posting type.</summary>
public sealed record LedgerGainLossAccountInputDto(CurrencyGainLossAccountType AccountType, string? MainAccountId);

/// <summary>The result of Recalculate ledger periods: how many ledger periods were added.</summary>
public sealed record LedgerPeriodRecalculationDto(int CreatedPeriods, int CreatedYears);
