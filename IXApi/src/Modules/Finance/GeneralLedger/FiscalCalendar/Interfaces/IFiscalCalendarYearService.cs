using IAX.IXApi.Infrastructure.Persistence.Services;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.FiscalCalendar
{
    public interface IFiscalCalendarYearService : IBaseService<IAX.IXApi.Modules.Finance.Entities.FiscalCalendarYear>
    {
        /// <summary>
        /// D365 Fiscal calendars > New year: creates the year with an opening period, operating
        /// periods of the given length in months, and a closing period on the last day.
        /// </summary>
        Task<(FiscalCalendarYearDto? Result, string? Error)> CreateWithPeriodsAsync(
            FiscalCalendarYearCreateDto input, CancellationToken ct);

        /// <summary>
        /// D365 Delete year: removes the year, its periods and the ledgers' status rows for them.
        /// A year with posted accounting is refused.
        /// </summary>
        Task<(bool Deleted, string? Error)> DeleteWithPeriodsAsync(long recId, CancellationToken ct);
    }
}
