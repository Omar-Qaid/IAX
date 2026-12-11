using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace IAX.IXApi.Modules.Finance.AccountsPayable;

[ApiController]
[Route("api/v1/[controller]")]
[DomainPermission("AccountsPayable", "PurchaseOrders", "View")]
public class VendorInvoiceController : ReadOnlyBaseController<VendInvoiceJour, VendInvoiceJourDto>
{
    private readonly IVendorInvoiceService _invoiceService;

    public VendorInvoiceController(
        IVendorInvoiceService service,
        ILogger<VendorInvoiceController> logger)
        : base(service, logger)
    {
        _invoiceService = service;
    }

    [HttpPost("{recId:long}")]
    [DomainPermission("AccountsPayable", "PurchaseOrders", "Post")]
    public async Task<IActionResult> Post(long recId, [FromBody] VendorInvoicePostDto input, CancellationToken ct) =>
        Present(await _invoiceService.PostAsync(recId, input, ct));

    private IActionResult Present(PurchResult result) =>
        this.PresentOutcome(result.StatusCode, result.Message, result.Data, "Vendor invoice operation failed.");
}
