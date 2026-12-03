namespace IAX.IXApi.Modules.Finance.Common.PartySettlement;

/// <summary>
/// Read side of customer and vendor settlement: Settlement history, View settlements and the list
/// behind Undo settlement. Settling and reversing stay with the existing Cust/Vend settlement
/// services; this service never writes.
/// </summary>
public interface IPartySettlementReadService
{
    /// <summary>The account's settlements in the current company, newest first.</summary>
    Task<IReadOnlyList<PartySettlementRowDto>> GetSettlementsAsync(
        PartySettlementRole role, string accountNum, PartySettlementQuery query, CancellationToken ct = default);

    /// <summary>
    /// The transaction and the transactions settled against it, or null when the transaction is
    /// not one of the account's transactions in the current company.
    /// </summary>
    Task<IReadOnlyList<PartySettledTransactionDto>?> GetSettledTransactionsAsync(
        PartySettlementRole role, string accountNum, long transRecId, CancellationToken ct = default);
}
