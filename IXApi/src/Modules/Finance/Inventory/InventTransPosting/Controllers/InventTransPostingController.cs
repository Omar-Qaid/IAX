using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;
using IAX.IXApi.Api.Controllers;

namespace IAX.IXApi.Modules.Finance.Inventory.InventTransPosting
{
    [ApiController]
    [Route("api/v1/InventTransPosting")]
    [DomainPermission("Inventory", "Inquiry", "View")]
    public sealed class InventTransPostingController(IInventTransPostingService service) : ControllerBase
    {
        [HttpGet("by-invent-trans/{inventTransId}")]
        public async Task<IActionResult> ByInventTransId(string inventTransId, CancellationToken ct)
        {
            var (items, error) = await service.ByInventTransIdAsync(inventTransId, ct);
            return this.OkOrRefuse(items, error);
        }

        [HttpGet("by-voucher/{voucher}")]
        public async Task<IActionResult> ByVoucher(string voucher, CancellationToken ct)
        {
            var (items, error) = await service.ByVoucherAsync(voucher, ct);
            return this.OkOrRefuse(items, error);
        }
    }
}
