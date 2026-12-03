namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;

/// <summary>
/// The tables this module owns, as covered by its registered seeders. The bank tables that live beside
/// the ledger in the module tree belong to Cash and bank, which declares them in its own catalog.
/// </summary>
public static class GeneralLedgerTableCatalog
{
    public static IReadOnlySet<string> MasterTypes { get; } = new HashSet<string>(StringComparer.Ordinal)
    {
        "CurrencyLedgerGainLossAccount",
        "FiscalCalendar",
        "FiscalCalendarPeriod",
        "FiscalCalendarYear",
        "Ledger",
        "LedgerChartOfAccounts",
        "LedgerFiscalCalendarPeriod",
        "LedgerFiscalCalendarYear",
        "LedgerGainLossAccount",
        "LedgerJournalName",
        "LedgerParameters",
        "LedgerStructure",
        "MainAccount",
    };

    /// <summary>
    /// Vouchers, their account entries and the subledger links are written by the posting services, and a
    /// ledger settlement by the settlement service. The daily journal and its lines are a document: the
    /// journal name above is the setup, the journal itself is entered or posted. Nothing here seeds them.
    /// </summary>
    public static IReadOnlySet<string> TransactionTypes { get; } = new HashSet<string>(StringComparer.Ordinal)
    {
        "AccountingDistribution",
        "AccountingEvent",
        "SourceDocumentHeader",
        "SourceDocumentLine",
        "SubledgerJournalAccountEntry",
        "SubledgerJournalAccountEntryDistribution",
        "SubledgerJournalEntry",
        "GeneralJournalAccountEntry",
        "GeneralJournalEntry",
        "LedgerJournalTable",
        "LedgerJournalTrans",
        "LedgerTransSettlement",
        "SubledgerVoucherGeneralJournalEntry",
    };

    /// <summary>
    /// Per-legal-entity main account overrides and per-period module access are configured by the
    /// operator when they are needed; a standard installation carries none, so no seeder owns them.
    /// </summary>
    public static IReadOnlySet<string> OperatorConfiguredTypes { get; } = new HashSet<string>(StringComparer.Ordinal)
    {
        // Credit management setup (D365 advanced feature; entities only, configured by the operator).
        "CredManGroup",
        "CredManParameters",
        "CredManReasonTable",
        "CredManStatusCheckSetup",
        "LedgerPeriodModuleAccessControl",
        "MainAccountLegalEntity",
        // Financial reasons: codes the operator defines.
        "ReasonTable",
    };
}
