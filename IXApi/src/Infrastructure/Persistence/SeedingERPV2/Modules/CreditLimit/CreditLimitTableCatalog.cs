namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.CreditLimit;

/// <summary>
/// The tables the Credit limit module owns (D365 Credit management). Basic credit limit itself lives
/// on CustParameters / CustTable, which Accounts receivable owns.
/// </summary>
public static class CreditLimitTableCatalog
{
    public static IReadOnlySet<string> MasterTypes { get; } = new HashSet<string>(StringComparer.Ordinal)
    {
        "CredManGroup",
        "CredManParameters",
        "CredManReasonTable",
        "CredManStatusCheckSetup",
    };

    /// <summary>Credit holds and credit limit adjustment journals are raised by the process; nothing seeds them.</summary>
    public static IReadOnlySet<string> TransactionTypes { get; } = new HashSet<string>(StringComparer.Ordinal)
    {
        "CredManBlockReason",
        "CredManCreditLimitAdjTable",
        "CredManCreditLimitAdjTrans",
        "CredManTable",
    };
}
