using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.LedgerAccount
{
    [ApiController]
    [Route("api/v1/[controller]")]
    [DomainPermission("GeneralLedger", "Accounts")]
    public class MainAccountCategoryController : BaseController<MainAccountCategory, MainAccountCategoryDto>
    {
        private readonly IMainAccountCategoryService _categories;

        public MainAccountCategoryController(
            IMainAccountCategoryService service,
            ILogger<MainAccountCategoryController>? logger = null)
            : base(service, logger ?? NullLogger<MainAccountCategoryController>.Instance)
        {
            _categories = service;
        }

        /// <summary>D365 "Link main accounts": the company's main accounts with a Linked flag for this category.</summary>
        [HttpGet("{id:long}/main-accounts")]
        public async Task<ActionResult<APIResponse<IReadOnlyList<MainAccountCategoryLinkDto>>>> GetMainAccounts(long id, CancellationToken ct)
            => Ok(APIResponse<IReadOnlyList<MainAccountCategoryLinkDto>>.Ok(await _categories.GetLinkableMainAccountsAsync(id, ct)));

        /// <summary>Saves the "Link main accounts" selection: exactly these main accounts use the category.</summary>
        [HttpPut("{id:long}/main-accounts")]
        public async Task<ActionResult<APIResponse<IReadOnlyList<MainAccountCategoryLinkDto>>>> LinkMainAccounts(
            long id, [FromBody] MainAccountCategoryLinkRequest request, CancellationToken ct)
            => Ok(APIResponse<IReadOnlyList<MainAccountCategoryLinkDto>>.Ok(
                await _categories.LinkMainAccountsAsync(id, request.MainAccountRecIds, ct), "Main accounts linked"));
    }
}
