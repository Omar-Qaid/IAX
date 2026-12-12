using IAX.IXApi.Modules.Finance.Common;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable.Invoice;

public sealed record SalesInvoiceResult(int StatusCode, object? Data = null, string? Message = null);

/// <summary>One posted invoice journal (CustInvoiceJour) of the invoice journal list and its Totals pane.</summary>
public sealed class CustInvoiceJourListRow
{
    public long RecId { get; init; }
    public string InvoiceId { get; init; } = string.Empty;
    public string InvoiceAccount { get; init; } = string.Empty;
    public string InvoicingName { get; init; } = string.Empty;
    public string SalesId { get; init; } = string.Empty;
    public string WorkerId { get; init; } = string.Empty;
    public string WorkerName { get; init; } = string.Empty;
    public string ProjId { get; init; } = string.Empty;
    public DateTime InvoiceDate { get; init; }
    public string LedgerVoucher { get; init; } = string.Empty;
    public string CurrencyCode { get; init; } = string.Empty;
    public decimal InvoiceAmount { get; init; }
    public decimal SalesTaxAmount { get; init; }
    public string IntercompanyCompanyId { get; init; } = string.Empty;
    public NoYes IntercompanyPosted { get; init; }
    public NoYes EInvoiceLineSpecific { get; init; }
    public decimal ExchRate { get; init; }
    public decimal SumLineDisc { get; init; }
    public decimal SalesBalance { get; init; }
    public decimal EndDisc { get; init; }
    public decimal SumMarkup { get; init; }
    public decimal CashDisc { get; init; }
    public DateTime CashDiscDate { get; init; }
    public DateTime DueDate { get; init; }
    public decimal Qty { get; init; }
    public decimal Volume { get; init; }
    public decimal Weight { get; init; }
    public string OrderAccount { get; init; } = string.Empty;
    public string CustGroup { get; init; } = string.Empty;
    public NoYes OneTimeCustomer { get; init; }
    public string LanguageId { get; init; } = string.Empty;
    public string PostingProfile { get; init; } = string.Empty;
}

/// <summary>One open invoice of D365 Open customer invoices, with its invoice journal when posted from one.</summary>
public sealed record CustOpenInvoiceRow(
    long OpenRecId, long TransRecId, string Invoice, string Voucher, string AccountNum, string Name,
    DateTime TransDate, DateTime DueDate, string CurrencyCode, decimal InvoiceAmount, decimal Payments,
    decimal AmountNotSettled, string Department, string CostCenter, string Worker, string WorkerName,
    CustInvoiceJourListRow? Journal);
