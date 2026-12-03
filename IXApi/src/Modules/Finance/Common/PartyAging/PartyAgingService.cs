using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.AccountsPayable;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Finance.Common.PartySettlement;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.Common.PartyAging;

/// <summary>
/// Aging statistics shared by customers and vendors. The project has no aging period definition
/// setup yet, so the standard definition is used: Current plus four 30-day periods and an older
/// remainder, counted back from the as-of date. The open amount of a transaction is
/// AmountMst - SettleAmountMst.
/// </summary>
public sealed class PartyAgingService(IUnitOfWork unitOfWork, ICompanyExecutionContext company) : IPartyAgingService
{
    public const string StandardDefinition = "Standard";
    private const int PeriodDays = 30;
    private DbContext Db => unitOfWork.Context;

    private sealed record Open(DateTime TransDate, DateTime DueDate, decimal OpenMst);

    public async Task<PartyAgingDto?> GetAsync(PartySettlementRole role, string accountNum, DateTime asOfDate,
        PartyAgingCriteria criteria, CancellationToken ct)
    {
        var area = company.GetDataAreaId();
        var account = (accountNum ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(area) || account.Length == 0) return null;
        var vendor = role == PartySettlementRole.Vendor;

        var party = vendor
            ? await Db.Set<VendTable>().AsNoTracking().Where(x => x.DataAreaId == area && x.AccountNum == account)
                .Select(x => (long?)x.Party).SingleOrDefaultAsync(ct)
            : await Db.Set<CustTable>().AsNoTracking().Where(x => x.DataAreaId == area && x.AccountNum == account)
                .Select(x => (long?)x.Party).SingleOrDefaultAsync(ct);
        if (party == null) return null;
        // DirPartyTable is the global address book, outside the company filter.
        var name = await Db.Set<DirPartyTable>().AsNoTracking().Where(x => x.RecId == party)
            .Select(x => x.Name).FirstOrDefaultAsync(ct) ?? string.Empty;

        var asOf = asOfDate.Date;
        var open = vendor
            ? await Db.Set<VendTrans>().AsNoTracking()
                .Where(x => x.DataAreaId == area && x.AccountNum == account && x.TransDate <= asOf
                    && x.AmountMst != x.SettleAmountMst)
                .Select(x => new Open(x.TransDate, x.DueDate, x.AmountMst - x.SettleAmountMst)).ToListAsync(ct)
            : await Db.Set<CustTrans>().AsNoTracking()
                .Where(x => x.DataAreaId == area && x.AccountNum == account && x.TransDate <= asOf
                    && x.AmountMst != x.SettleAmountMst)
                .Select(x => new Open(x.TransDate, x.DueDate, x.AmountMst - x.SettleAmountMst)).ToListAsync(ct);

        // The sign that raises the balance owed: positive for a customer, negative for a vendor.
        var sign = vendor ? -1m : 1m;
        DateTime DateOf(Open o) =>
            (criteria == PartyAgingCriteria.DueDate && o.DueDate != default ? o.DueDate : o.TransDate).Date;

        // Newest first, as the screen lists them from the oldest: Current, 30, 60, 90, 120, 120+.
        var bounds = new List<(string Period, DateTime? Start, DateTime? End)>
        {
            ("Current", asOf.AddDays(-(PeriodDays - 1)), null)
        };
        for (var i = 1; i <= 4; i++)
            bounds.Add(((i * PeriodDays).ToString(), asOf.AddDays(-((i + 1) * PeriodDays - 1)), asOf.AddDays(-(i * PeriodDays))));
        bounds.Add(($"{4 * PeriodDays}+", null, asOf.AddDays(-(5 * PeriodDays))));

        PartyAgingPeriodDto Row(string period, DateTime? start, DateTime? end, IEnumerable<Open> rows)
        {
            var amounts = rows.Select(x => x.OpenMst * sign).ToList();
            var invoices = amounts.Where(x => x > 0).Sum();
            var payments = amounts.Where(x => x < 0).Sum();
            return new PartyAgingPeriodDto(period, start, end, invoices, payments, invoices + payments);
        }

        var periods = bounds
            .Select(b => Row(b.Period, b.Start, b.End,
                open.Where(o => (b.Start == null || DateOf(o) >= b.Start) && (b.End == null || DateOf(o) <= b.End))))
            .Reverse()
            .ToList();
        var total = Row("Total", null, null, open);
        return new PartyAgingDto(account, name, asOf, criteria, StandardDefinition, periods, total);
    }
}
