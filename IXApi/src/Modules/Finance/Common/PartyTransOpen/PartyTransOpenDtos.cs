namespace IAX.IXApi.Modules.Finance.Common.PartyTransOpen;

/// <summary>
/// One open part of a customer or vendor transaction (D365 CustTransOpen / VendTransOpen), as the
/// Edit command of the transactions inquiry shows it. Cash discount fields are empty for vendors,
/// whose open records carry no cash discount yet.
/// </summary>
public sealed record PartyTransOpenRowDto(
    long RecId,
    long RefRecId,
    string AccountNum,
    DateTime TransDate,
    decimal AmountMst,
    decimal AmountCur,
    DateTime DueDate,
    DateTime? CashDiscDate,
    decimal PossibleCashDisc);

/// <summary>The fields of an open transaction that can be changed after posting.</summary>
public sealed record PartyTransOpenUpdateDto(DateTime DueDate);
