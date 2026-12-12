using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;
using IAX.IXApi.Api.Controllers;

namespace IAX.IXApi.Modules.Finance.Foundation.Dimensions.AccountStructure.Controllers
{
    [ApiController]
    [Route("api/v1/AccountStructure")]
    [DomainPermission("GeneralLedger", "Dimensions")]
    public sealed class AccountStructureController(IAccountStructureService service) : ControllerBase
    {
        private const string StructureNotFound = "Account structure not found";

        [HttpGet]
        public async Task<IActionResult> List(CancellationToken ct)
        {
            var (items, error) = await service.ListAsync(ct);
            return this.EnvelopeOrRefuse(items, error);
        }

        [HttpPost]
        [DomainPermission("GeneralLedger", "Dimensions", "Edit")]
        public async Task<IActionResult> Create(AccountStructureCreateDto input, CancellationToken ct)
        {
            var (result, error) = await service.CreateAsync(input, ct);
            return this.EnvelopeOrRefuse(result, error);
        }

        /// <summary>Activates a draft so it begins constraining what may post.</summary>
        [HttpPost("{name}/activate")]
        [DomainPermission("GeneralLedger", "Dimensions", "Edit")]
        public async Task<IActionResult> Activate(string name, CancellationToken ct)
        {
            var (result, error) = await service.ActivateAsync(name, ct);
            return this.EnvelopeOrNotFound(result, error, StructureNotFound);
        }

        [HttpPost("{name}/assign-to-ledger")]
        [DomainPermission("GeneralLedger", "Dimensions", "Edit")]
        public async Task<IActionResult> AssignToLedger(string name, CancellationToken ct)
        {
            var (result, error) = await service.AssignToLedgerAsync(name, ct);
            return this.EnvelopeOrNotFound(result, error, StructureNotFound);
        }

        [HttpPost("{name}/remove-from-ledger")]
        [DomainPermission("GeneralLedger", "Dimensions", "Edit")]
        public async Task<IActionResult> RemoveFromLedger(string name, CancellationToken ct)
        {
            var (result, error) = await service.RemoveFromLedgerAsync(name, ct);
            return this.EnvelopeOrNotFound(result, error, StructureNotFound);
        }
    }
}
