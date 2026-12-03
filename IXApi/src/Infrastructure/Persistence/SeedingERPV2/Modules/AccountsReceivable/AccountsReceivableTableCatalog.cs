namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.AccountsReceivable;

/// <summary>
/// The tables this module owns, as covered by its registered seeders. The charges codes, terms and
/// delivery modes a sales order also needs belong to Foundation, which declares them in its own catalog.
/// </summary>
public static class AccountsReceivableTableCatalog
{
    public static IReadOnlySet<string> MasterTypes { get; } = new HashSet<string>(StringComparer.Ordinal)
    {
        "CustGroup",
        "CustLedger",
        "CustLedgerAccounts",
        "CustParameters",
        "CustPaymModeTable",
        "CustTable",
        "PriceDiscAdmName",
        "PriceDiscGroup",
        "PriceDiscTable",
        "ReturnDispositionCode",
        "ReturnReasonCode",
        "SalesParameters",
        "SalesPool",
    };

    /// <summary>
    /// The sales order, the confirmation, the packing slip, the invoices, the collections and every
    /// balance they leave behind are written by the sales and receivable services as each document is
    /// posted. A trade-agreement journal and its lines are entered and applied as a document, the
    /// collection letters are raised by the collections process, the reservation rows by reservation,
    /// and the exchange-rate adjustment by revaluation. Nothing here seeds them.
    /// </summary>
    public static IReadOnlySet<string> TransactionTypes { get; } = new HashSet<string>(StringComparer.Ordinal)
    {
        // Credit management holds and credit limit adjustment journals.
        "CredManBlockReason",
        "CredManCreditLimitAdjTable",
        "CredManCreditLimitAdjTrans",
        "CredManTable",
        "CustCollectionLetterJour",
        "CustCollectionLetterLine",
        "CustCollectionLetterTable",
        "CustCollectionLetterTrans",
        "CustConfirmJour",
        "CustConfirmTrans",
        "CustExchRateAdjustment",
        "CustInvoiceJour",
        "CustInvoiceLine",
        "CustInvoiceTable",
        "CustInvoiceTrans",
        "CustPackingSlipJour",
        "CustPackingSlipTrans",
        "CustPackingSlipTransHistory",
        "CustPackingSlipVersion",
        "CustQuotationJour",
        "CustQuotationTrans",
        "CustRelatedInvoice",
        "CustSettlement",
        "CustTrans",
        "CustTransOpen",
        "PriceDiscAdmTable",
        "PriceDiscAdmTrans",
        "SalesLine",
        "SalesQuotationLine",
        "SalesQuotationTable",
        "SalesTable",
        "SpecTrans",
    };
}
