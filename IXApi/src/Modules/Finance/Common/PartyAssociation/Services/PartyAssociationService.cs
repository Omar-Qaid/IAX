using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.Common.PartyAssociation;

/// <inheritdoc />
public sealed class PartyAssociationService : IPartyAssociationService
{
    private const int MaxPageSize = 200;
    private readonly IUnitOfWork _unitOfWork;

    public PartyAssociationService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    private DbContext Db => _unitOfWork.Context;

    public async Task<PartyAssociationDto?> GetAsync(
        PartyAssociationRole role, string accountNum, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(accountNum)) return null;
        var account = await FindAccountAsync(role, accountNum.Trim(), tracking: false, ct);
        return account == null ? null : await ToDtoAsync(role, account.AccountNum, account.Party, ct);
    }

    public async Task<PartyLookupPageDto> SearchPartiesAsync(
        PartyAssociationRole role, string? search, int pageNumber, int pageSize, CancellationToken ct = default)
    {
        pageNumber = Math.Max(1, pageNumber);
        pageSize = Math.Clamp(pageSize, 1, MaxPageSize);

        // DirPartyTable is the global address book: it is excluded from the company query filter.
        var query = Db.Set<DirPartyTable>().AsNoTracking().Where(party => party.IsActive == NoYes.Yes);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(party =>
                party.PartyNumber.Contains(term) || party.Name.Contains(term) || party.NameAlias.Contains(term));
        }

        var total = await query.CountAsync(ct);
        var rows = await query
            .OrderBy(party => party.PartyNumber)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(party => new { party.RecId, party.PartyNumber, party.Name, party.NameAlias })
            .ToListAsync(ct);

        var partyIds = rows.Select(row => row.RecId).ToList();
        var accounts = await AccountsByPartyAsync(role, partyIds, ct);
        return new PartyLookupPageDto(
            rows.Select(row => new PartyLookupRowDto(
                row.RecId, row.PartyNumber, row.Name, row.NameAlias,
                accounts.TryGetValue(row.RecId, out var list) ? (IReadOnlyList<string>)list : Array.Empty<string>())).ToList(),
            pageNumber,
            Math.Max(1, (int)Math.Ceiling(total / (double)pageSize)),
            total);
    }

    public async Task<PartyAssociationResult> ChangeAsync(
        PartyAssociationRole role, string accountNum, ChangePartyAssociationInput input, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(accountNum))
            return new PartyAssociationResult(400, Message: "An account number is required.");
        if (input == null || input.NewPartyRecId <= 0)
            return new PartyAssociationResult(400, Message: "Select the new party record.");

        var account = await FindAccountAsync(role, accountNum.Trim(), tracking: true, ct);
        if (account == null)
            return new PartyAssociationResult(404, Message: $"{RoleLabel(role)} account {accountNum.Trim()} was not found.");

        var currentParty = account.Party ?? 0;
        if (input.ExpectedCurrentPartyRecId.HasValue && input.ExpectedCurrentPartyRecId.Value != currentParty)
            return new PartyAssociationResult(409,
                Message: "The account's party association was changed by someone else. Refresh and try again.");
        if (input.NewPartyRecId == currentParty)
            return new PartyAssociationResult(422, Message: "The account is already associated with the selected party.");

        var newParty = await Db.Set<DirPartyTable>().AsNoTracking()
            .Where(party => party.RecId == input.NewPartyRecId)
            .Select(party => new { party.RecId, party.PartyNumber, party.IsActive })
            .SingleOrDefaultAsync(ct);
        if (newParty == null)
            return new PartyAssociationResult(404, Message: "The selected party record was not found.");
        if (newParty.IsActive != NoYes.Yes)
            return new PartyAssociationResult(422, Message: $"Party {newParty.PartyNumber} is inactive.");

        // Role conflict: a party can hold the customer (or vendor) role only once per company.
        // Merging two accounts onto one party is a different operation with its own rules.
        var conflicts = await AccountsByPartyAsync(role, new List<long> { newParty.RecId }, ct);
        if (conflicts.TryGetValue(newParty.RecId, out var holders) && holders.Count > 0)
            return new PartyAssociationResult(422,
                Message: $"Party {newParty.PartyNumber} is already associated with {RoleLabel(role).ToLowerInvariant()} account {holders[0]} in this company.");

        // Only the party reference changes. AccountNum, balances, CustTrans/VendTrans, open
        // transactions, settlements, orders and posted invoices all stay on the same account; the
        // previous party is left untouched because it can still be used by another role or company.
        account.SetParty(newParty.RecId);
        try
        {
            await _unitOfWork.CompleteAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            _unitOfWork.Context.ChangeTracker.Clear();
            return new PartyAssociationResult(409,
                Message: "The account was changed by someone else. Refresh and try again.");
        }

        return new PartyAssociationResult(200,
            await ToDtoAsync(role, account.AccountNum, newParty.RecId, ct),
            "Party association changed.");
    }

    private async Task<AccountRow?> FindAccountAsync(
        PartyAssociationRole role, string accountNum, bool tracking, CancellationToken ct)
    {
        // CustTable and VendTable are company-specific: the global query filter limits them to the
        // current company, so the same account number in another company is never touched.
        if (role == PartyAssociationRole.Customer)
        {
            var customers = tracking ? Db.Set<CustTable>() : Db.Set<CustTable>().AsNoTracking();
            var customer = await customers.SingleOrDefaultAsync(x => x.AccountNum == accountNum, ct);
            return customer == null
                ? null
                : new AccountRow(customer.AccountNum, customer.Party == 0 ? (long?)null : customer.Party, party => customer.Party = party);
        }

        var vendors = tracking ? Db.Set<VendTable>() : Db.Set<VendTable>().AsNoTracking();
        var vendor = await vendors.SingleOrDefaultAsync(x => x.AccountNum == accountNum, ct);
        return vendor == null
            ? null
            : new AccountRow(vendor.AccountNum, vendor.Party is null or 0 ? null : vendor.Party, party => vendor.Party = party);
    }

    private async Task<Dictionary<long, List<string>>> AccountsByPartyAsync(
        PartyAssociationRole role, List<long> partyIds, CancellationToken ct)
    {
        if (partyIds.Count == 0) return new Dictionary<long, List<string>>();
        var pairs = role == PartyAssociationRole.Customer
            ? await Db.Set<CustTable>().AsNoTracking()
                .Where(x => partyIds.Contains(x.Party))
                .Select(x => new { Party = x.Party, x.AccountNum }).ToListAsync(ct)
            : await Db.Set<VendTable>().AsNoTracking()
                .Where(x => x.Party != null && partyIds.Contains(x.Party.Value))
                .Select(x => new { Party = x.Party!.Value, x.AccountNum }).ToListAsync(ct);
        return pairs
            .GroupBy(x => x.Party)
            .ToDictionary(g => g.Key, g => g.Select(x => x.AccountNum).OrderBy(x => x).ToList());
    }

    private async Task<PartyAssociationDto> ToDtoAsync(
        PartyAssociationRole role, string accountNum, long? partyRecId, CancellationToken ct)
    {
        var party = partyRecId is > 0
            ? await Db.Set<DirPartyTable>().AsNoTracking()
                .Where(x => x.RecId == partyRecId.Value)
                .Select(x => new { x.RecId, x.PartyNumber, x.Name, x.NameAlias })
                .SingleOrDefaultAsync(ct)
            : null;
        return new PartyAssociationDto(
            role == PartyAssociationRole.Customer ? "customer" : "vendor",
            accountNum,
            party?.RecId ?? 0,
            party?.PartyNumber ?? string.Empty,
            party?.Name ?? string.Empty,
            party?.NameAlias ?? string.Empty);
    }

    private static string RoleLabel(PartyAssociationRole role) =>
        role == PartyAssociationRole.Customer ? "Customer" : "Vendor";

    private sealed record AccountRow(string AccountNum, long? Party, Action<long> SetParty);
}
