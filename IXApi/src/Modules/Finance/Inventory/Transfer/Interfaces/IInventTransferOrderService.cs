namespace IAX.IXApi.Modules.Finance.Inventory.Transfer;

public interface IInventTransferOrderService
{
    Task<(InventTransferOrderDto? Order, string? Error)> CreateAsync(InventTransferCreateDto input, CancellationToken ct);

    /// <summary>Ships the requested quantities: stock leaves the source warehouse into transit.</summary>
    Task<(InventTransferOrderDto? Order, string? Error)> ShipAsync(string transferId, InventTransferPostDto input, CancellationToken ct);

    /// <summary>Receives the requested quantities: stock leaves transit into the destination.</summary>
    Task<(InventTransferOrderDto? Order, string? Error)> ReceiveAsync(string transferId, InventTransferPostDto input, CancellationToken ct);

    /// <summary>Replaces a Created (nothing shipped) order's header and lines, keeping its number.</summary>
    Task<(InventTransferOrderDto? Order, string? Error)> UpdateAsync(string transferId, InventTransferCreateDto input, CancellationToken ct);

    /// <summary>Deletes a Created (nothing shipped) order with its planned inventory transactions.</summary>
    Task<string?> DeleteAsync(string transferId, CancellationToken ct);

    Task<(InventTransferOrderDto? Order, string? Error)> GetAsync(string transferId, CancellationToken ct);

    /// <summary>The transfer orders of the company, newest first; null when no company is selected.</summary>
    Task<IReadOnlyList<InventTransferOrderListDto>?> ListAsync(CancellationToken ct);
}
