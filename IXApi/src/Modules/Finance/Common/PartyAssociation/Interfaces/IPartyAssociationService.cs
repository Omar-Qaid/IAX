namespace IAX.IXApi.Modules.Finance.Common.PartyAssociation;

/// <summary>
/// D365 "Change party association": re-points CustTable.Party / VendTable.Party to another
/// DirPartyTable record. The account number, its transactions, open balances, settlements, orders
/// and posted documents stay on the same account; the old party is neither renamed, merged nor deleted.
/// </summary>
public interface IPartyAssociationService
{
    Task<PartyAssociationDto?> GetAsync(PartyAssociationRole role, string accountNum, CancellationToken ct = default);

    Task<PartyLookupPageDto> SearchPartiesAsync(
        PartyAssociationRole role, string? search, int pageNumber, int pageSize, CancellationToken ct = default);

    Task<PartyAssociationResult> ChangeAsync(
        PartyAssociationRole role, string accountNum, ChangePartyAssociationInput input, CancellationToken ct = default);
}
