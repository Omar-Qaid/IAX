namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.AccountsPayable;

/// <summary>The tables this module owns, as covered by its registered seeders.</summary>
public static class AccountsPayableTableCatalog
{
    public static IReadOnlySet<string> MasterTypes { get; } = new HashSet<string>(StringComparer.Ordinal)
    {
        "PurchParameters",
        "VendBankAccount",
        "VendGroup",
        "VendLedger",
        "VendLedgerAccounts",
        "VendParameters",
        "VendPaymModeTable",
        "VendTable",
    };

    /// <summary>
    /// The purchase order, the product receipt, the pending and posted vendor invoices, the payments and
    /// every balance they leave behind are written by the purchase and payable services as each document
    /// is posted. The quantity match and the receipt accrual are derived from them, and the exchange-rate
    /// adjustment by revaluation. Nothing here seeds them.
    /// </summary>
    public static IReadOnlySet<string> TransactionTypes { get; } = new HashSet<string>(StringComparer.Ordinal)
    {
        "PurchLine",
        "PurchPrepayTable",
        "PurchReceiptAccrual",
        "PurchTable",
        "VendExchRateAdjustment",
        "VendInvoiceInfoLine",
        "VendInvoiceInfoSubLine",
        "VendInvoiceInfoSubTable",
        "VendInvoiceInfoTable",
        "VendInvoiceJour",
        "VendInvoicePackingSlipQuantityMatch",
        "VendInvoiceTrans",
        "VendPackingSlipJour",
        "VendPackingSlipTrans",
        "VendPackingSlipTransHistory",
        "VendPackingSlipVersion",
        "VendPurchOrderJour",
        "VendPurchOrderTrans",
        "VendSettlement",
        "VendTrans",
        "VendTransOpen",
    };
}
