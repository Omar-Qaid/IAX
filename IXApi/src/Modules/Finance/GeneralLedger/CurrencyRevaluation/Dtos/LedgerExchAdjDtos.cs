namespace IAX.IXApi.Modules.Finance.GeneralLedger.CurrencyRevaluation;

/// <summary>Parameters of the D365 Foreign currency revaluation dialog.</summary>
public sealed record LedgerExchAdjRequest(DateOnly FromDate, DateOnly ToDate, DateOnly DateOfRate,
    LedgerExchAdjMainAccounts MainAccounts = LedgerExchAdjMainAccounts.All, IReadOnlyList<string>? Currencies = null,
    bool ExcludeReportingCurrency = false);

/// <summary>One revalued balance: a ledger account in one transaction currency.</summary>
public sealed record LedgerExchAdjLine(long LedgerDimension, string LedgerAccount, string MainAccountId, string Name,
    string CurrencyCode, decimal TransactionBalance, decimal AccountingBalance, decimal RevaluedAmount,
    decimal Adjustment, decimal ReportingAdjustment, string GainLossAccount);

public sealed record LedgerExchAdjRow(long RecId, DateTime ProcessDateTime, string LegalEntity, DateTime FromDate,
    DateTime ToDate, DateTime DateOfRate, LedgerExchAdjMainAccounts MainAccounts, string Currencies, string Voucher,
    bool Reversed, string ReversalVoucher, bool Reviewed, string Notes);

public sealed record LedgerExchAdjUpdate(bool Reviewed, string? Notes);

public sealed record LedgerExchAdjReverseRequest(DateOnly? PostingDate);
