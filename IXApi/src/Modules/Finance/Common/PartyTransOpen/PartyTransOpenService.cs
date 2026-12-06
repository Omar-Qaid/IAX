using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.AccountsPayable;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Finance.Common.PartySettlement;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.Common.PartyTransOpen;

/// <summary>
/// D365 Edit open transaction (CustTransOpen / VendTransOpen) for customers and vendors. Only the
/// due date changes after posting; the amounts stay as settlement left them. The transaction's own
/// due date follows its earliest open due date, so aging by due date and the inquiries agree.
/// </summary>
public sealed class PartyTransOpenService(IUnitOfWork unitOfWork, ICompanyExecutionContext company) : IPartyTransOpenService
{
    private DbContext Db => unitOfWork.Context;

    public async Task<IReadOnlyList<PartyTransOpenRowDto>?> GetAsync(PartySettlementRole role, long transRecId,
        CancellationToken ct)
    {
        var area = company.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return null;
        if (role == PartySettlementRole.Vendor)
        {
            if (!await Db.Set<VendTrans>().AnyAsync(x => x.DataAreaId == area && x.RecId == transRecId, ct)) return null;
            return await Db.Set<VendTransOpen>().AsNoTracking()
                .Where(x => x.DataAreaId == area && x.RefRecId == transRecId)
                .OrderBy(x => x.DueDate)
                .Select(x => new PartyTransOpenRowDto(x.RecId, x.RefRecId, x.AccountNum, x.TransDate, x.AmountMst,
                    x.AmountCur, x.DueDate, null, 0m))
                .ToListAsync(ct);
        }
        if (!await Db.Set<CustTrans>().AnyAsync(x => x.DataAreaId == area && x.RecId == transRecId, ct)) return null;
        return await Db.Set<CustTransOpen>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.RefRecId == transRecId)
            .OrderBy(x => x.DueDate)
            .Select(x => new PartyTransOpenRowDto(x.RecId, x.RefRecId, x.AccountNum, x.TransDate, x.AmountMst,
                x.AmountCur, x.DueDate, x.CashDiscDate == default ? null : x.CashDiscDate, x.PossibleCashDisc))
            .ToListAsync(ct);
    }

    public async Task<PartyTransOpenRowDto?> UpdateAsync(PartySettlementRole role, long openRecId,
        PartyTransOpenUpdateDto update, CancellationToken ct)
    {
        var area = company.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return null;
        var dueDate = update.DueDate.Date;
        if (role == PartySettlementRole.Vendor)
        {
            var open = await Db.Set<VendTransOpen>()
                .SingleOrDefaultAsync(x => x.DataAreaId == area && x.RecId == openRecId, ct);
            if (open == null) return null;
            Validate(open.TransDate, dueDate);
            open.DueDate = dueDate;
            var trans = await Db.Set<VendTrans>().SingleAsync(x => x.DataAreaId == area && x.RecId == open.RefRecId, ct);
            trans.DueDate = await EarliestAsync(Db.Set<VendTransOpen>()
                .Where(x => x.DataAreaId == area && x.RefRecId == open.RefRecId && x.RecId != open.RecId)
                .Select(x => x.DueDate), dueDate, ct);
            await unitOfWork.CompleteAsync(ct);
            return new PartyTransOpenRowDto(open.RecId, open.RefRecId, open.AccountNum, open.TransDate, open.AmountMst,
                open.AmountCur, open.DueDate, null, 0m);
        }
        var custOpen = await Db.Set<CustTransOpen>()
            .SingleOrDefaultAsync(x => x.DataAreaId == area && x.RecId == openRecId, ct);
        if (custOpen == null) return null;
        Validate(custOpen.TransDate, dueDate);
        custOpen.DueDate = dueDate;
        var custTrans = await Db.Set<CustTrans>().SingleAsync(x => x.DataAreaId == area && x.RecId == custOpen.RefRecId, ct);
        custTrans.DueDate = await EarliestAsync(Db.Set<CustTransOpen>()
            .Where(x => x.DataAreaId == area && x.RefRecId == custOpen.RefRecId && x.RecId != custOpen.RecId)
            .Select(x => x.DueDate), dueDate, ct);
        await unitOfWork.CompleteAsync(ct);
        return new PartyTransOpenRowDto(custOpen.RecId, custOpen.RefRecId, custOpen.AccountNum, custOpen.TransDate,
            custOpen.AmountMst, custOpen.AmountCur, custOpen.DueDate,
            custOpen.CashDiscDate == default ? null : custOpen.CashDiscDate, custOpen.PossibleCashDisc);
    }

    private static void Validate(DateTime transDate, DateTime dueDate)
    {
        if (dueDate == default) throw new InvalidOperationException("Enter a due date.");
        if (dueDate < transDate.Date)
            throw new InvalidOperationException("The due date cannot be before the transaction date.");
    }

    private static async Task<DateTime> EarliestAsync(IQueryable<DateTime> others, DateTime changed, CancellationToken ct)
    {
        var dates = await others.ToListAsync(ct);
        dates.Add(changed);
        return dates.Min();
    }
}
