using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.LedgerAccount
{
    [ApiController]
    [Route("api/v1/[controller]")]
    [DomainPermission("GeneralLedger", "Accounts")]
    public class MainAccountController : BaseController<MainAccount, MainAccountDto>
    {
        private readonly IUnitOfWork _work;
        private readonly ICurrentUserService _user;

        public MainAccountController(
            IMainAccountService service,
            IUnitOfWork work,
            ICurrentUserService user,
            ILogger<MainAccountController>? logger = null)
            : base(service, logger ?? NullLogger<MainAccountController>.Instance)
        {
            _work = work;
            _user = user;
        }

        [HttpGet("manual-entry")]
        public async Task<IActionResult> ManualEntry(CancellationToken ct)
        {
            var area = _user.GetDataAreaId();
            if (string.IsNullOrWhiteSpace(area)) return UnprocessableEntity(new { error = "A company must be selected." });
            var db = _work.Context;
            var company = await db.Set<CompanyInfo>().AsNoTracking()
                .Where(x => x.DataAreaId == area).Select(x => x.RecId).FirstOrDefaultAsync(ct);
            if (company == 0) return UnprocessableEntity(new { error = "The selected company does not exist." });
            var values = await (from account in db.Set<MainAccount>().AsNoTracking()
                                join legal in db.Set<MainAccountLegalEntity>().AsNoTracking()
                                    on account.RecId equals legal.MainAccount
                                where account.DataAreaId == area && legal.LegalEntity == company
                                select new { account.RecId, legal.DoNotAllowManualEntry })
                .ToDictionaryAsync(x => x.RecId, x => x.DoNotAllowManualEntry == NoYes.Yes, ct);
            return Ok(new { success = true, data = values });
        }

        public sealed record ManualEntryRequest(bool DoNotAllowManualEntry);

        [HttpPut("{id:long}/manual-entry")]
        public async Task<IActionResult> SaveManualEntry(long id, [FromBody] ManualEntryRequest request, CancellationToken ct)
        {
            var area = _user.GetDataAreaId();
            if (string.IsNullOrWhiteSpace(area)) return UnprocessableEntity(new { error = "A company must be selected." });
            var db = _work.Context;
            var company = await db.Set<CompanyInfo>().AsNoTracking()
                .Where(x => x.DataAreaId == area).Select(x => x.RecId).FirstOrDefaultAsync(ct);
            if (company == 0) return UnprocessableEntity(new { error = "The selected company does not exist." });
            if (!await db.Set<MainAccount>().AsNoTracking()
                .AnyAsync(x => x.RecId == id && x.DataAreaId == area, ct)) return NotFound();
            var legal = await db.Set<MainAccountLegalEntity>()
                .SingleOrDefaultAsync(x => x.MainAccount == id && x.LegalEntity == company, ct);
            if (legal == null && request.DoNotAllowManualEntry)
            {
                legal = new MainAccountLegalEntity { MainAccount = id, LegalEntity = company, DataAreaId = area };
                db.Set<MainAccountLegalEntity>().Add(legal);
            }
            if (legal != null)
            {
                legal.DoNotAllowManualEntry = request.DoNotAllowManualEntry ? NoYes.Yes : NoYes.No;
                await db.SaveChangesAsync(ct);
            }
            return Ok(new { success = true, data = request.DoNotAllowManualEntry });
        }
    }
}
