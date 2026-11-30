namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Inventory;

/// <summary>The tables this module owns, as covered by its registered seeders.</summary>
public static class InventoryTableCatalog
{
    public static IReadOnlySet<string> MasterTypes { get; } = new HashSet<string>(StringComparer.Ordinal)
    {
        "EcoResCategory",
        "EcoResCategoryHierarchy",
        "EcoResDistinctProduct",
        "EcoResProduct",
        "EcoResProductCategory",
        "EcoResProductLifecycleState",
        "EcoResProductTranslation",
        "EcoResStorageDimensionGroup",
        "EcoResStorageDimensionGroupFldSetup",
        "EcoResTrackingDimensionGroup",
        "EcoResTrackingDimensionGroupFldSetup",
        "EcoResStorageDimensionGroupItem",
        "EcoResTrackingDimensionGroupItem",
        "InventCountGroup",
        "InventDim",
        "InventItemBarcode",
        "InventItemGroup",
        "InventItemGroupItem",
        "InventItemInventSetup",
        "InventItemLocation",
        "InventItemPrice",
        "InventItemPurchSetup",
        "InventItemSalesSetup",
        "InventItemSetupSupplyType",
        "InventJournalName",
        "InventLocation",
        "InventModelGroup",
        "InventModelGroupItem",
        "InventPackagingGroup",
        "InventPackagingUnit",
        "InventParameters",
        "InventPosting",
        "InventSite",
        "InventTable",
        "InventTableModule",
        "UnitOfMeasure",
        "UnitOfMeasureBaseUnit",
        "UnitOfMeasureConversion",
        "UnitOfMeasureInternalCode",
        "WHSInventStatus",
        "WMSLocation",
    };

    /// <summary>
    /// Movement, valuation and the journals that cause them are posted by the inventory services as
    /// documents are updated. Batch and serial numbers are raised by a tracked receipt, on-hand and the
    /// unit conversion cache are derived, and the transaction-origin rows link a movement back to the
    /// order line that caused it. Nothing here seeds them.
    /// </summary>
    public static IReadOnlySet<string> TransactionTypes { get; } = new HashSet<string>(StringComparer.Ordinal)
    {
        "InventBatch",
        "InventClosing",
        "InventCountJour",
        "InventJournalTable",
        "InventJournalTrans",
        "InventSerial",
        "InventSettlement",
        "InventSum",
        "InventTrans",
        "InventTransOrigin",
        "InventTransOriginPurchLine",
        "InventTransOriginSalesLine",
        "InventTransOriginTransferReceive",
        "InventTransOriginTransferShip",
        "InventTransOriginTransferTransitFrom",
        "InventTransOriginTransferTransitTo",
        "InventTransPosting",
        "InventTransferJour",
        "InventTransferLine",
        "InventTransferTable",
        "UnitOfMeasureConversionCache",
    };
}
