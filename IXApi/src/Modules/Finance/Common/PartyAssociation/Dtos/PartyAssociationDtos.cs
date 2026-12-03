namespace IAX.IXApi.Modules.Finance.Common.PartyAssociation;

/// <summary>Which account master the association belongs to: CustTable or VendTable.</summary>
public enum PartyAssociationRole
{
    Customer,
    Vendor,
}

/// <summary>The account and the DirPartyTable record it is currently associated with.</summary>
public sealed record PartyAssociationDto(
    string Role,
    string AccountNum,
    long PartyRecId,
    string PartyNumber,
    string PartyName,
    string PartyNameAlias);

/// <summary>
/// One row of the "New party record" lookup. <c>AssociatedAccounts</c> lists the accounts of the
/// requested role in the current company that already use this party.
/// </summary>
public sealed record PartyLookupRowDto(
    long RecId,
    string PartyNumber,
    string Name,
    string NameAlias,
    IReadOnlyList<string> AssociatedAccounts);

public sealed record PartyLookupPageDto(
    IReadOnlyList<PartyLookupRowDto> Data,
    int PageNumber,
    int TotalPages,
    int TotalRecords);

/// <summary>
/// The selected party, plus the party the client saw when it opened the dialog so a change made
/// by someone else in between is rejected instead of silently overwritten.
/// </summary>
public sealed record ChangePartyAssociationInput(long NewPartyRecId, long? ExpectedCurrentPartyRecId);

public sealed record PartyAssociationResult(int StatusCode, PartyAssociationDto? Data = null, string? Message = null);
