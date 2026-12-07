using IAX.IXApi.Modules.Finance.Common;

namespace IAX.IXApi.Modules.Finance.Inventory;

public sealed class InventJournalTableDto
{
    public long RecId { get; set; }
    public string JournalId { get; set; } = string.Empty;
    public string JournalNameId { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public InventJournalType JournalType { get; set; }
    public int NumOfLines { get; set; }
    public bool Posted { get; set; }
    public bool CountingFrozen { get; set; }
    public bool CountingConfirmed { get; set; }
    public DateTime? PostedDateTime { get; set; }
    public string InventSiteId { get; set; } = string.Empty;
    public string InventLocationId { get; set; } = string.Empty;
    public List<InventJournalTransDto> Lines { get; set; } = [];
}

public sealed class InventJournalCreateDto
{
    public string JournalNameId { get; set; } = string.Empty;
    /// <summary>
    /// The journal type when no name is given: the name then defaults from the inventory
    /// parameters for that type (D365 InventParameters journal name defaults).
    /// </summary>
    public InventJournalType? JournalType { get; set; }
    public string Description { get; set; } = string.Empty;
    public string InventSiteId { get; set; } = string.Empty;
    public string InventLocationId { get; set; } = string.Empty;
    /// <summary>D365 InventJournalTable.Worker (HcmWorker RecId): the employee responsible, e.g. for a count; 0 for none.</summary>
    public long Worker { get; set; }
}

public sealed class InventJournalTransDto
{
    public long RecId { get; set; }
    public decimal LineNum { get; set; }
    public DateTime TransDate { get; set; }
    public string ItemId { get; set; } = string.Empty;
    public string InventDimId { get; set; } = string.Empty;
    public string ToInventDimId { get; set; } = string.Empty;
    public string InventSiteId { get; set; } = string.Empty;
    public string InventLocationId { get; set; } = string.Empty;
    public string InventBatchId { get; set; } = string.Empty;
    public string InventSerialId { get; set; } = string.Empty;
    public string InventStatusId { get; set; } = string.Empty;
    public string WmsLocationId { get; set; } = string.Empty;
    public string ToWmsLocationId { get; set; } = string.Empty;
    public string ToInventSiteId { get; set; } = string.Empty;
    public string ToInventLocationId { get; set; } = string.Empty;
    public decimal Qty { get; set; }
    public decimal UnitQty { get; set; }
    public decimal InventOnHand { get; set; }
    public decimal Counted { get; set; }
    public string Unit { get; set; } = string.Empty;
    public decimal CostPrice { get; set; }
    public decimal CostAmount { get; set; }
    public long LedgerDimension { get; set; }
}

public sealed class InventJournalLineInputDto
{
    public DateTime TransDate { get; set; }
    public string ItemId { get; set; } = string.Empty;
    public string InventSiteId { get; set; } = string.Empty;
    public string InventLocationId { get; set; } = string.Empty;
    public string InventBatchId { get; set; } = string.Empty;
    public string InventSerialId { get; set; } = string.Empty;
    public string InventStatusId { get; set; } = string.Empty;
    public string WmsLocationId { get; set; } = string.Empty;
    public string ToInventSiteId { get; set; } = string.Empty;
    public string ToInventLocationId { get; set; } = string.Empty;
    public string ToWmsLocationId { get; set; } = string.Empty;
    public decimal Qty { get; set; }
    public decimal? UnitQty { get; set; }
    public decimal Counted { get; set; }
    public string Unit { get; set; } = string.Empty;
    public decimal CostPrice { get; set; }
    public long LedgerDimension { get; set; }
}

/// <summary>The scope a counting journal generates its lines from. An empty value does not filter.</summary>
public sealed class InventCountingLinesInputDto
{
    public DateTime? TransDate { get; set; }
    public string? ItemId { get; set; }
    public string? ItemGroupId { get; set; }
    public string? CountGroupId { get; set; }
    public string? InventSiteId { get; set; }
    public string? InventLocationId { get; set; }

    /// <summary>Count only item/dimension combinations that currently hold stock. On by default.</summary>
    public bool OnHandOnly { get; set; } = true;
}

public sealed record InventCountingLinesResultDto(
    int LinesCreated,
    int Skipped,
    IReadOnlyList<string> Problems,
    InventJournalTableDto? Journal);

/// <summary>A lookup row. Unit is the item's inventory unit (InventTableModule, Inventory) for item rows.</summary>
public sealed record InventJournalLookupDto(string Code, string Description)
{
    public string? Unit { get; init; }
    /// <summary>Journal names only: the journal type the name creates, so a page offers its own names.</summary>
    public InventJournalType? JournalType { get; init; }
}

public sealed class InventJournalLookupsDto
{
    public List<InventJournalLookupDto> JournalNames { get; set; } = [];
    public List<InventJournalLookupDto> Items { get; set; } = [];
    public List<InventJournalLookupDto> Sites { get; set; } = [];
    public List<InventJournalLookupDto> Warehouses { get; set; } = [];
    public List<InventJournalLookupDto> Units { get; set; } = [];
    /// <summary>Default journal name per journal type, from the inventory parameters (empty when not set).</summary>
    public Dictionary<InventJournalType, string> DefaultJournalNames { get; set; } = [];
}

public sealed class InventJournalPostResultDto
{
    public string JournalId { get; set; } = string.Empty;
    public bool Posted { get; set; }
    public DateTime PostedDateTime { get; set; }
    public int InventoryTransactionsCreated { get; set; }
    public int LedgerEntriesCreated { get; set; }
    public List<string> Vouchers { get; set; } = [];
}

