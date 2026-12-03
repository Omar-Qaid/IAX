namespace IAX.IXApi.Modules.Finance.Common.PartySettlement;

/// <summary>Which subledger the settlements belong to: CustSettlement or VendSettlement.</summary>
public enum PartySettlementRole
{
    Customer,
    Vendor,
}

/// <summary>
/// One settlement row of an account, seen from one of the two transactions it settled
/// (D365 CustSettlement / VendSettlement, as shown by Settlement history and Undo settlement).
/// </summary>
/// <remarks>
/// Amounts are the settled amounts of the row's own transaction (positive for a debit such as an
/// invoice, negative for a credit such as a payment). A reversal is its own row with the amounts
/// negated and <c>CanBeReversed</c> false.
/// </remarks>
public sealed record PartySettlementRowDto(
    long RecId,
    string SettlementVoucher,
    DateTime SettlementDate,
    string AccountNum,
    string Company,
    long TransRecId,
    string Voucher,
    string Invoice,
    string TransactionType,
    DateTime TransDate,
    DateTime DueDate,
    string CurrencyCode,
    decimal AmountSettledCur,
    decimal AmountSettledMst,
    decimal CashDiscountUsed,
    decimal ExchangeAdjustment,
    long OffsetRecId,
    string OffsetVoucher,
    string OffsetInvoice,
    string OffsetAccountNum,
    string OffsetCompany,
    string OffsetCurrencyCode,
    decimal OffsetAmountCur,
    string CreatedBy,
    bool CanBeReversed);

/// <summary>
/// One transaction of D365 "View settlements": the selected transaction itself, and every
/// transaction it was settled against with the amount that settlement moved.
/// </summary>
public sealed record PartySettledTransactionDto(
    long RecId,
    bool IsSelected,
    string Voucher,
    string Invoice,
    string TransactionType,
    DateTime TransDate,
    DateTime SettlementDate,
    string CurrencyCode,
    decimal DocumentAmountCur,
    decimal AmountSettledCur,
    decimal AmountSettledMst,
    decimal BalanceCur,
    string PaymentReference,
    string Company);

public sealed record PartySettlementQuery(long? TransRecId, DateTime? FromDate, DateTime? ToDate, bool ReversibleOnly);
