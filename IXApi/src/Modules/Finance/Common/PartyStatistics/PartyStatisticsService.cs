using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.AccountsPayable;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Finance.Common.PartySettlement;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.Common.PartyStatistics;

/// <summary>
/// Customer and vendor statistics, shared by both roles. Amounts are accounting-currency amounts
/// shown as positive values: an invoice raises what the customer owes (positive AmountMst) and what
/// the company owes a vendor (negative AmountMst), and a payment does the opposite.
/// </summary>
public sealed class PartyStatisticsService(IUnitOfWork unitOfWork, ICompanyExecutionContext company)
    : IPartyStatisticsService
{
    private DbContext Db => unitOfWork.Context;

    private sealed record Trans(DateTime TransDate, string Invoice, string Voucher, LedgerTransType TransType,
        decimal AmountMst, DateTime Closed);

    public async Task<PartyStatisticsDto?> GetAsync(PartySettlementRole role, string accountNum, DateTime today,
        CancellationToken ct)
    {
        var area = company.GetDataAreaId();
        var account = (accountNum ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(area) || account.Length == 0) return null;
        var vendor = role == PartySettlementRole.Vendor;

        var master = vendor
            ? await Db.Set<VendTable>().AsNoTracking().Where(x => x.DataAreaId == area && x.AccountNum == account)
                .Select(x => new { Party = (long?)x.Party, x.CreatedAt, x.LastModifiedAt }).SingleOrDefaultAsync(ct)
            : await Db.Set<CustTable>().AsNoTracking().Where(x => x.DataAreaId == area && x.AccountNum == account)
                .Select(x => new { Party = (long?)x.Party, x.CreatedAt, x.LastModifiedAt }).SingleOrDefaultAsync(ct);
        if (master == null) return null;
        // DirPartyTable is the global address book, outside the company filter.
        var name = await Db.Set<DirPartyTable>().AsNoTracking().Where(x => x.RecId == master.Party)
            .Select(x => x.Name).FirstOrDefaultAsync(ct) ?? string.Empty;

        var trans = vendor
            ? await Db.Set<VendTrans>().AsNoTracking().Where(x => x.DataAreaId == area && x.AccountNum == account)
                .Select(x => new Trans(x.TransDate, x.Invoice, x.Voucher, x.TransType, x.AmountMst, x.Closed)).ToListAsync(ct)
            : await Db.Set<CustTrans>().AsNoTracking().Where(x => x.DataAreaId == area && x.AccountNum == account)
                .Select(x => new Trans(x.TransDate, x.Invoice, x.Voucher, x.TransType, x.AmountMst, x.Closed)).ToListAsync(ct);

        // The sign that raises the balance owed: positive for a customer, negative for a vendor.
        var sign = vendor ? -1m : 1m;
        bool IsInvoice(Trans t) => t.Invoice.Length > 0 && t.AmountMst * sign > 0;
        bool IsPayment(Trans t) => t.TransType == LedgerTransType.Payment;

        var invoices = trans.Where(IsInvoice).OrderBy(x => x.TransDate).ToList();
        var payments = trans.Where(IsPayment).OrderBy(x => x.TransDate).ToList();
        var lastInvoice = invoices.LastOrDefault();
        var lastPayment = payments.LastOrDefault();

        var running = 0m;
        var highest = 0m;
        foreach (var t in trans.OrderBy(x => x.TransDate))
        {
            running += t.AmountMst * sign;
            if (running > highest) highest = running;
        }

        var day = today.Date;
        var monthStart = new DateTime(day.Year, day.Month, 1);
        var lastMonthStart = monthStart.AddMonths(-1);
        var yearStart = new DateTime(day.Year, 1, 1);
        PartyStatisticsPeriodDto Period(string id, DateTime? from, DateTime to)
        {
            bool In(Trans t) => (from == null || t.TransDate.Date >= from) && t.TransDate.Date <= to;
            var periodInvoices = invoices.Where(In).ToList();
            var periodPayments = payments.Where(In).ToList();
            var settled = periodInvoices.Where(x => x.Closed != default && x.Closed >= x.TransDate).ToList();
            return new PartyStatisticsPeriodDto(id, from, to,
                periodInvoices.Count, periodInvoices.Sum(x => x.AmountMst * sign),
                periodPayments.Count, periodPayments.Sum(x => -x.AmountMst * sign),
                settled.Count == 0 ? 0 : (int)Math.Round(settled.Average(x => (x.Closed.Date - x.TransDate.Date).TotalDays)));
        }

        var periods = new List<PartyStatisticsPeriodDto>
        {
            Period("CurrentMonth", monthStart, monthStart.AddMonths(1).AddDays(-1)),
            Period("LastMonth", lastMonthStart, monthStart.AddDays(-1)),
            Period("YearToDate", yearStart, day),
            Period("LastYear", yearStart.AddYears(-1), yearStart.AddDays(-1)),
            Period("Total", null, day),
        };

        return new PartyStatisticsDto(account, name,
            lastInvoice?.TransDate, lastInvoice?.Invoice ?? string.Empty, lastInvoice == null ? 0m : lastInvoice.AmountMst * sign,
            lastPayment?.TransDate, lastPayment?.Voucher ?? string.Empty, lastPayment == null ? 0m : -lastPayment.AmountMst * sign,
            master.CreatedAt, master.LastModifiedAt, highest,
            invoices.Count == 0 ? 0m : decimal.Round(invoices.Average(x => x.AmountMst * sign), 2),
            periods);
    }
}
