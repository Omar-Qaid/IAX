using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Shared.Application.Contracts;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.JournalEntry
{
    [ApiController]
    [Route("api/v1/[controller]")]
    [DomainPermission("GeneralLedger", "JournalEntries")]
    public class GeneralJournalEntryController : ReadOnlyBaseController<GeneralJournalEntry, GeneralJournalEntryDto>
    {
        // Posted accounting is produced by posting services, never by generic CRUD endpoints.
        public GeneralJournalEntryController(
            IGeneralJournalEntryService service,
            ILogger<GeneralJournalEntryController>? logger = null)
            : base(service, logger ?? NullLogger<GeneralJournalEntryController>.Instance)
        {
        }
    }
}
