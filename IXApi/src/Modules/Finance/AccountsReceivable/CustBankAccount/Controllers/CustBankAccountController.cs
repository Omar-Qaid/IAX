using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable;

/// <summary>D365 customer bank accounts (Accounts receivable &gt; Customers &gt; Bank accounts).</summary>
[ApiController]
[Route("api/v1/[controller]")]
[DomainPermission("AccountsReceivable", "Customers")]
public class CustBankAccountController : BaseController<CustBankAccount, CustBankAccountDto>
{
    public CustBankAccountController(ICustBankAccountService service, ILogger<CustBankAccountController> logger)
        : base(service, logger)
    {
    }
}
