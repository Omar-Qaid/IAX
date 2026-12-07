using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.Inventory.Transfer
{
    [ApiController]
    [Route("api/v1/InventTransferOrder")]
    [DomainPermission("Inventory", "Inquiry", "View")]
    public sealed class InventTransferOrderController(IInventTransferOrderService service) : ControllerBase
    {
        [HttpGet]
        public async Task<IActionResult> List(CancellationToken ct)
        {
            var orders = await service.ListAsync(ct);
            return orders == null ? UnprocessableEntity(new { error = "A company must be selected." }) : Ok(orders);
        }

        [HttpGet("{transferId}")]
        public async Task<IActionResult> Get(string transferId, CancellationToken ct)
        {
            var (order, error) = await service.GetAsync(transferId, ct);
            if (order != null) return Ok(order);
            return error == null ? NotFound() : UnprocessableEntity(new { error });
        }

        [HttpPost]
        [DomainPermission("Inventory", "Posting", "Edit")]
        public async Task<IActionResult> Create(InventTransferCreateDto input, CancellationToken ct) =>
            Result(await service.CreateAsync(input, ct));

        [HttpPut("{transferId}")]
        [DomainPermission("Inventory", "Posting", "Edit")]
        public async Task<IActionResult> Update(string transferId, InventTransferCreateDto input, CancellationToken ct) =>
            Result(await service.UpdateAsync(transferId, input, ct));

        [HttpDelete("{transferId}")]
        [DomainPermission("Inventory", "Posting", "Edit")]
        public async Task<IActionResult> Delete(string transferId, CancellationToken ct)
        {
            var error = await service.DeleteAsync(transferId, ct);
            return error == null ? NoContent() : UnprocessableEntity(new { error });
        }

        [HttpPost("{transferId}/ship")]
        [DomainPermission("Inventory", "Posting", "Edit")]
        public async Task<IActionResult> Ship(string transferId, InventTransferPostDto input, CancellationToken ct) =>
            Result(await service.ShipAsync(transferId, input, ct));

        [HttpPost("{transferId}/receive")]
        [DomainPermission("Inventory", "Posting", "Edit")]
        public async Task<IActionResult> Receive(string transferId, InventTransferPostDto input, CancellationToken ct) =>
            Result(await service.ReceiveAsync(transferId, input, ct));

        private IActionResult Result((InventTransferOrderDto? Order, string? Error) result) =>
            result.Order != null ? Ok(result.Order) : UnprocessableEntity(new { result.Error });
    }
}
