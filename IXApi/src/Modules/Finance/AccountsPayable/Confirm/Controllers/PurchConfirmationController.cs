using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace IAX.IXApi.Modules.Finance.AccountsPayable;

[ApiController]
[Route("api/v1/[controller]")]
[DomainPermission("AccountsPayable", "PurchaseOrders", "View")]
public class PurchConfirmationController : ReadOnlyBaseController<VendPurchOrderJour, VendPurchOrderJourDto>
{
    private readonly IPurchConfirmationService _confirmationService;

    public PurchConfirmationController(
        IPurchConfirmationService service,
        ILogger<PurchConfirmationController> logger)
        : base(service, logger)
    {
        _confirmationService = service;
    }

    [HttpPost("{recId:long}")]
    [DomainPermission("AccountsPayable", "PurchaseOrders", "Confirm")]
    public async Task<IActionResult> Confirm(long recId, CancellationToken ct) =>
        Present(await _confirmationService.ConfirmAsync(recId, ct));

    private IActionResult Present(PurchResult result) =>
        this.PresentOutcome(result.StatusCode, result.Message, result.Data, "Purchase confirmation failed.");
}
