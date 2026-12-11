using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace IAX.IXApi.Modules.Finance.AccountsPayable;

[ApiController]
[Route("api/v1/[controller]")]
[DomainPermission("AccountsPayable", "PurchaseOrders", "View")]
public class ProductReceiptController : ReadOnlyBaseController<VendPackingSlipJour, VendPackingSlipJourDto>
{
    private readonly IProductReceiptService _receiptService;

    public ProductReceiptController(
        IProductReceiptService service,
        ILogger<ProductReceiptController> logger)
        : base(service, logger)
    {
        _receiptService = service;
    }

    [HttpPost("{recId:long}")]
    [DomainPermission("AccountsPayable", "PurchaseOrders", "Post")]
    public async Task<IActionResult> Post(long recId, [FromBody] ProductReceiptPostDto input, CancellationToken ct) =>
        Present(await _receiptService.PostAsync(recId, input, ct));

    [HttpPost("{recId:long}/correct")]
    [DomainPermission("AccountsPayable", "PurchaseOrders", "Post")]
    public async Task<IActionResult> Correct(long recId, [FromBody] ProductReceiptCorrectionDto input, CancellationToken ct) =>
        Present(await _receiptService.CorrectAsync(recId, input, ct));

    [HttpPost("{recId:long}/cancel")]
    [DomainPermission("AccountsPayable", "PurchaseOrders", "Post")]
    public async Task<IActionResult> Cancel(long recId, [FromBody] ProductReceiptCancelDto input, CancellationToken ct) =>
        Present(await _receiptService.CancelAsync(recId, input.AccountingDate, ct));

    private IActionResult Present(PurchResult result) =>
        this.PresentOutcome(result.StatusCode, result.Message, result.Data, "Product receipt failed.");
}
