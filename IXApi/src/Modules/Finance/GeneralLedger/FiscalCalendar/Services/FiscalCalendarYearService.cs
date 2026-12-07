using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.FiscalCalendar
{
    public class FiscalCalendarYearService : BaseService<IAX.IXApi.Modules.Finance.Entities.FiscalCalendarYear>, IFiscalCalendarYearService
    {
        private DbContext Db => _unitOfWork.Context;

        public FiscalCalendarYearService(IUnitOfWork unitOfWork, ICurrentUserService currentUser) : base(unitOfWork, currentUser)
        {
        }

        public FiscalCalendarYearService(IUnitOfWork unitOfWork) : this(unitOfWork, NullCurrentUserService.Instance)
        {
        }

        public async Task<(FiscalCalendarYearDto? Result, string? Error)> CreateWithPeriodsAsync(
            FiscalCalendarYearCreateDto input, CancellationToken ct)
        {
            var name = (input.Name ?? string.Empty).Trim();
            var start = input.StartDate.Date;
            var end = input.EndDate.Date;
            if (name.Length == 0) return (null, "Fiscal year is required.");
            if (end < start) return (null, "The end date cannot precede the start date.");
            if (input.PeriodLengthMonths is < 1 or > 12) return (null, "The period length must be 1 to 12 months.");
            if (!await Db.Set<Entities.FiscalCalendar>().AnyAsync(x => x.RecId == input.FiscalCalendar, ct))
                return (null, "The fiscal calendar was not found.");
            var years = await Db.Set<FiscalCalendarYear>().AsNoTracking()
                .Where(x => x.FiscalCalendar == input.FiscalCalendar).ToListAsync(ct);
            if (years.Any(x => string.Equals(x.Name, name, StringComparison.OrdinalIgnoreCase)))
                return (null, $"Fiscal year '{name}' already exists in this calendar.");
            if (years.Any(x => x.StartDate.Date <= end && x.EndDate.Date >= start))
                return (null, "The fiscal year overlaps an existing year of this calendar.");

            var year = new FiscalCalendarYear
            {
                FiscalCalendar = input.FiscalCalendar, Name = name, StartDate = start, EndDate = end
            };
            Db.Add(year);
            await Db.SaveChangesAsync(ct);

            var periods = new List<FiscalCalendarPeriod>
            {
                NewPeriod(year, 0, FiscalPeriodType.Opening, start, start, 1)
            };
            var number = 1;
            for (var from = start; from <= end; from = from.AddMonths(input.PeriodLengthMonths), number++)
            {
                var to = from.AddMonths(input.PeriodLengthMonths).AddDays(-1);
                if (to > end) to = end;
                var month = (from.Year - start.Year) * 12 + from.Month - start.Month + 1;
                periods.Add(NewPeriod(year, number, FiscalPeriodType.Operating, from, to, month));
            }
            var lastMonth = periods[^1].Month;
            periods.Add(NewPeriod(year, number, FiscalPeriodType.Closing, end, end, lastMonth));
            Db.AddRange(periods);
            await _unitOfWork.CompleteAsync(ct);

            return (new FiscalCalendarYearDto
            {
                RecId = year.RecId, FiscalCalendar = year.FiscalCalendar, Name = year.Name,
                StartDate = year.StartDate, EndDate = year.EndDate,
                Periods = periods.Select(x => new FiscalCalendarPeriodDto
                {
                    RecId = x.RecId, FiscalCalendar = x.FiscalCalendar, FiscalCalendarYear = x.FiscalCalendarYear,
                    Name = x.Name, ShortName = x.ShortName, Type = (int)x.Type, StartDate = x.StartDate,
                    EndDate = x.EndDate, Month = x.Month, Quarter = x.Quarter
                }).ToList()
            }, null);
        }

        public async Task<(bool Deleted, string? Error)> DeleteWithPeriodsAsync(long recId, CancellationToken ct)
        {
            var year = await Db.Set<FiscalCalendarYear>().FirstOrDefaultAsync(x => x.RecId == recId, ct);
            if (year == null) return (false, null);
            if (await Db.Set<GeneralJournalEntry>().AnyAsync(x => x.FiscalCalendarYear == recId, ct))
                return (false, $"Fiscal year '{year.Name}' has posted transactions and cannot be deleted.");

            var periods = await Db.Set<FiscalCalendarPeriod>().Where(x => x.FiscalCalendarYear == recId).ToListAsync(ct);
            var periodIds = periods.Select(x => x.RecId).ToList();
            var ledgerPeriods = await Db.Set<LedgerFiscalCalendarPeriod>().IgnoreQueryFilters()
                .Where(x => periodIds.Contains(x.FiscalCalendarPeriod)).ToListAsync(ct);
            var ledgerPeriodIds = ledgerPeriods.Select(x => x.RecId).ToList();
            Db.RemoveRange(await Db.Set<LedgerPeriodModuleAccessControl>().IgnoreQueryFilters()
                .Where(x => ledgerPeriodIds.Contains(x.LedgerFiscalCalendarPeriod)).ToListAsync(ct));
            Db.RemoveRange(ledgerPeriods);
            Db.RemoveRange(await Db.Set<LedgerFiscalCalendarYear>().IgnoreQueryFilters()
                .Where(x => x.FiscalCalendarYear == recId).ToListAsync(ct));
            Db.RemoveRange(periods);
            Db.Remove(year);
            await _unitOfWork.CompleteAsync(ct);
            return (true, null);
        }

        private static FiscalCalendarPeriod NewPeriod(FiscalCalendarYear year, int number, FiscalPeriodType type,
            DateTime start, DateTime end, int month) => new()
        {
            FiscalCalendar = year.FiscalCalendar, FiscalCalendarYear = year.RecId,
            Name = $"Period {number}", ShortName = string.Empty, Type = type,
            StartDate = start, EndDate = end, Month = month, Quarter = Math.Min(4, (month - 1) / 3 + 1)
        };
    }
}
