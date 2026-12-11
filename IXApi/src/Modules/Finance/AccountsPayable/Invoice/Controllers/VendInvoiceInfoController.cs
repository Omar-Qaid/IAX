using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Modules.Identity.Permissions;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace IAX.IXApi.Modules.Finance.AccountsPayable;

[ApiController]
[Route("api/v1/[controller]")]
[DomainPermission("AccountsPayable", "PurchaseOrders", "View")]
public class VendInvoiceInfoController : ReadOnlyBaseController<VendInvoiceInfoTable, VendInvoiceInfoTableDto>
{
    private readonly IVendInvoiceInfoService _pending;

    public VendInvoiceInfoController(
        IVendInvoiceInfoService service,
        ILogger<VendInvoiceInfoController> logger)
        : base(service, logger)
    {
        _pending = service;
    }

    /// <summary>Enters and holds a pending vendor invoice against a purchase order.</summary>
    [HttpPost("order/{recId:long}")]
    [DomainPermission("AccountsPayable", "PurchaseOrders", "Post")]
    public async Task<IActionResult> CreateFromOrder(long recId, [FromBody] VendInvoiceInfoCreateDto input, CancellationToken ct) =>
        Present(await _pending.CreateFromOrderAsync(recId, input, ct));

    [HttpGet("{parmId}")]
    public async Task<IActionResult> GetByParmId(string parmId, CancellationToken ct) =>
        Present(await _pending.GetByParmIdAsync(parmId, ct));

    /// <summary>Discards a held pending vendor invoice without posting it.</summary>
    [HttpDelete("{parmId}")]
    [DomainPermission("AccountsPayable", "PurchaseOrders", "Post")]
    public async Task<IActionResult> Discard(string parmId, CancellationToken ct) =>
        Present(await _pending.DiscardAsync(parmId, ct));

    /// <summary>Posts a held pending vendor invoice.</summary>
    [HttpPost("{parmId}/post")]
    [DomainPermission("AccountsPayable", "PurchaseOrders", "Post")]
    public async Task<IActionResult> Post(string parmId, CancellationToken ct) =>
        Present(await _pending.PostAsync(parmId, ct));

    private IActionResult Present(PurchResult result) =>
        this.PresentOutcome(result.StatusCode, result.Message, result.Data, "Pending vendor invoice failed.");
}
