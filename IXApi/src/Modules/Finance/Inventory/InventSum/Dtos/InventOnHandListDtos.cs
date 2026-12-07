namespace IAX.IXApi.Modules.Finance.Inventory;

/// <summary>
/// Filters and dimension display of the D365 On-hand list (InventOnhandItemListPage).
/// The dimensions shown decide how InventSum is summed: an item is one row per combination of
/// the displayed dimensions, every other dimension is summed away.
/// </summary>
public sealed class InventOnHandListQueryDto
{
    public string? ItemId { get; init; }
    public string? SiteId { get; init; }
    public string? WarehouseId { get; init; }
    public string? BatchId { get; init; }
    public string? SerialId { get; init; }
    public string? SearchName { get; init; }

    /// <summary>Displayed dimensions: site, warehouse, location, batch, serial, status, licensePlate.</summary>
    public string? Dimensions { get; init; }

    /// <summary>D365 "Closed transactions": also show rows whose quantities are all zero.</summary>
    public bool ClosedTransactions { get; init; }
}

/// <summary>One row of the On-hand list, summed over the dimensions that are not displayed.</summary>
public sealed class InventOnHandListRowDto
{
    public string Id { get; init; } = string.Empty;
    public string ItemNumber { get; init; } = string.Empty;
    public string ProductName { get; init; } = string.Empty;
    public string SearchName { get; init; } = string.Empty;
    public string Site { get; init; } = string.Empty;
    public string Warehouse { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public string BatchNumber { get; init; } = string.Empty;
    public string SerialNumber { get; init; } = string.Empty;
    public string InventoryStatus { get; init; } = string.Empty;
    public string LicensePlate { get; init; } = string.Empty;
    public decimal PhysicalInventory { get; init; }
    public decimal PhysicalReserved { get; init; }
    public decimal AvailablePhysical { get; init; }
    public decimal OrderedInTotal { get; init; }
    public decimal OnOrder { get; init; }
    public decimal OrderedReserved { get; init; }
    public decimal AvailableForReservation { get; init; }
    public decimal TotalAvailable { get; init; }
    public string InventoryUnit { get; init; } = string.Empty;
    public string ProductIdentification { get; init; } = string.Empty;
}
