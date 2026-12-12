namespace IAX.IXApi.Modules.Finance.GeneralLedger.Ledger;

/// <summary>Ledger form actions that are not plain field edits of the Ledger record.</summary>
public interface ILedgerSetupService
{
    /// <summary>
    /// The company ledger's exchange gain and loss accounts, one row per posting type; with a currency,
    /// that currency's override (D365 Currency revaluation accounts, CurrencyLedgerGainLossAccount).
    /// </summary>
    Task<(IReadOnlyList<LedgerGainLossAccountDto>? Items, string? Error)> GainLossAccountsAsync(CancellationToken ct,
        string? currencyCode = null);

    /// <summary>Replaces the ledger's exchange gain and loss accounts, or those of one currency.</summary>
    Task<(IReadOnlyList<LedgerGainLossAccountDto>? Items, string? Error)> SaveGainLossAccountsAsync(
        IReadOnlyList<LedgerGainLossAccountInputDto> input, CancellationToken ct, string? currencyCode = null);

    /// <summary>
    /// D365 "Recalculate ledger periods": adds the ledger period (and year) status rows that are
    /// missing for the periods of the ledger's fiscal calendar. New rows are Open; existing rows
    /// keep their status.
    /// </summary>
    Task<(LedgerPeriodRecalculationDto? Result, string? Error)> RecalculatePeriodsAsync(CancellationToken ct);
}
