using IAX.IXApi.Modules.Finance.Common.PartySettlement;

namespace IAX.IXApi.Modules.Finance.Common.PartyTransOpen;

public interface IPartyTransOpenService
{
    /// <summary>The open records of one posted transaction; null when the transaction is not in the company.</summary>
    Task<IReadOnlyList<PartyTransOpenRowDto>?> GetAsync(PartySettlementRole role, long transRecId, CancellationToken ct);

    /// <summary>Changes the due date of one open record; null when it is not in the company.</summary>
    Task<PartyTransOpenRowDto?> UpdateAsync(PartySettlementRole role, long openRecId, PartyTransOpenUpdateDto update,
        CancellationToken ct);
}
