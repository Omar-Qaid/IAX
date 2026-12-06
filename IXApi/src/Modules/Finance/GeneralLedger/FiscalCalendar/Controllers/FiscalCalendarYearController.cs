using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.FiscalCalendar
{
    [ApiController]
    [Route("api/v1/[controller]")]
    [DomainPermission("GeneralLedger", "FiscalCalendars")]
    public class FiscalCalendarYearController : BaseController<IAX.IXApi.Modules.Finance.Entities.FiscalCalendarYear, FiscalCalendarYearDto>
    {
        private readonly IFiscalCalendarYearService _years;

        public FiscalCalendarYearController(IFiscalCalendarYearService service, ILogger<FiscalCalendarYearController> logger) : base(service, logger)
        {
            _years = service;
        }

        /// <summary>New year: the year with its opening, operating and closing periods.</summary>
        [HttpPost("with-periods")]
        [DomainPermission("GeneralLedger", "FiscalCalendars", "Create")]
        public async Task<IActionResult> CreateWithPeriods(FiscalCalendarYearCreateDto input, CancellationToken ct)
        {
            var (result, error) = await _years.CreateWithPeriodsAsync(input, ct);
            return result != null ? Ok(result) : UnprocessableEntity(new { error });
        }

        /// <summary>Delete year: the year, its periods and the ledgers' status rows for them.</summary>
        [HttpDelete("{recId:long}/with-periods")]
        [DomainPermission("GeneralLedger", "FiscalCalendars", "Delete")]
        public async Task<IActionResult> DeleteWithPeriods(long recId, CancellationToken ct)
        {
            var (deleted, error) = await _years.DeleteWithPeriodsAsync(recId, ct);
            if (deleted) return Ok(new { deleted });
            return error == null ? NotFound() : UnprocessableEntity(new { error });
        }
    }
}
