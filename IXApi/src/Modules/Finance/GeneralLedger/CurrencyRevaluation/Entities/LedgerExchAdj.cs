using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Domain.Entities;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.CurrencyRevaluation;

/// <summary>Which main accounts a D365 general ledger foreign currency revaluation includes.</summary>
public enum LedgerExchAdjMainAccounts
{
    All = 0,
    BalanceSheet = 1,
    ProfitAndLoss = 2
}

/// <summary>
/// D365 Foreign currency revaluation (LedgerExchAdj form): one general ledger revaluation run of a
/// legal entity, with its criteria, the voucher it posted and its reversal.
/// </summary>
public sealed class LedgerExchAdj : Entity<long>
{
    public DateTime ProcessDateTime { get; set; }
    public DateTime FromDate { get; set; }
    public DateTime ToDate { get; set; }
    public DateTime DateOfRate { get; set; }
    public LedgerExchAdjMainAccounts MainAccounts { get; set; }
    /// <summary>Currencies revalued, comma separated; empty means every foreign currency.</summary>
    public string Currencies { get; set; } = string.Empty;
    public NoYes ExcludeReportingCurrency { get; set; }
    public CurrentToOperationsPostingLayer PostingLayer { get; set; }
    public string Voucher { get; set; } = string.Empty;
    public NoYes Reversed { get; set; }
    public string ReversalVoucher { get; set; } = string.Empty;
    public NoYes Reviewed { get; set; }
    public string Notes { get; set; } = string.Empty;
}
