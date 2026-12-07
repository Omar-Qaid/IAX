using System.Globalization;
using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Inventory.InventoryStatus.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;
using ReleasedItem = IAX.IXApi.Modules.Finance.Entities.InventTable;

namespace IAX.IXApi.Modules.Finance.Inventory;

public sealed class InventOnHandService : BaseService<InventSum>, IInventOnHandService
{
    private readonly ICompanyExecutionContext company;
    private IUnitOfWork unitOfWork => _unitOfWork;

    public InventOnHandService(IUnitOfWork unitOfWork, ICurrentUserService currentUser, ICompanyExecutionContext company)
        : base(unitOfWork, currentUser)
    {
        this.company = company;
    }

    public InventOnHandService(IUnitOfWork unitOfWork, ICompanyExecutionContext company)
        : this(unitOfWork, NullCurrentUserService.Instance, company)
    {
    }

    public async Task<List<InventOnHandDto>?> ListAsync(CancellationToken ct = default)
        => await SearchAsync(null, null, null, ct);

    public async Task<List<InventOnHandDto>?> SearchAsync(string? itemId, string? siteId, string? warehouseId,
        CancellationToken ct = default)
    {
        var companyId = company.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(companyId)) return null;
        return await Query(companyId, itemId, null, siteId, warehouseId, true).ToListAsync(ct);
    }

    public async Task<InventOnHandPageDto?> SearchPageAsync(string? itemId, string? itemGroupId, string? siteId,
        string? warehouseId, bool includeZero, int page, int pageSize, CancellationToken ct = default)
    {
        var companyId = company.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(companyId)) return null;
        var query = Query(companyId, itemId, itemGroupId, siteId, warehouseId, includeZero);
        var total = await query.CountAsync(ct);
        var rows = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return new InventOnHandPageDto(page, pageSize, total, rows);
    }

    public async Task<List<InventOnHandListRowDto>?> OnHandListAsync(InventOnHandListQueryDto query,
        CancellationToken ct = default)
    {
        var companyId = company.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(companyId)) return null;
        var shown = (query.Dimensions ?? string.Empty)
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        bool site = shown.Contains("site"), warehouse = shown.Contains("warehouse"),
            location = shown.Contains("location"), batch = shown.Contains("batch"),
            serial = shown.Contains("serial"), status = shown.Contains("status"),
            licensePlate = shown.Contains("licensePlate");
        string? Filter(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
        // The filter pane matches "begins with", as the D365 filter pane does by default.
        var itemId = Filter(query.ItemId);
        var siteId = Filter(query.SiteId);
        var warehouseId = Filter(query.WarehouseId);
        var batchId = Filter(query.BatchId);
        var serialId = Filter(query.SerialId);
        var searchName = Filter(query.SearchName);
        var context = unitOfWork.Context;

        var lines = from summary in context.Set<InventSum>().AsNoTracking()
                    join item in context.Set<ReleasedItem>().AsNoTracking()
                        on new { summary.DataAreaId, summary.ItemId } equals new { item.DataAreaId, item.ItemId }
                    join dimension in context.Set<InventDim>().AsNoTracking()
                        on new { summary.DataAreaId, summary.InventDimId } equals new { dimension.DataAreaId, dimension.InventDimId }
                    where summary.DataAreaId == companyId
                        && (itemId == null || summary.ItemId.StartsWith(itemId))
                        && (searchName == null || item.NameAlias.StartsWith(searchName))
                        && (siteId == null || dimension.InventSiteId.StartsWith(siteId))
                        && (warehouseId == null || dimension.InventLocationId.StartsWith(warehouseId))
                        && (batchId == null || dimension.InventBatchId.StartsWith(batchId))
                        && (serialId == null || dimension.InventSerialId.StartsWith(serialId))
                    let blocked = context.Set<WHSInventStatus>().Any(x => x.DataAreaId == companyId
                        && x.InventStatusId == dimension.InventStatusId && x.InventStatusBlocking == NoYes.Yes)
                    select new
                    {
                        summary.ItemId,
                        Site = site ? dimension.InventSiteId : "",
                        Warehouse = warehouse ? dimension.InventLocationId : "",
                        Location = location ? dimension.WmsLocationId : "",
                        Batch = batch ? dimension.InventBatchId : "",
                        Serial = serial ? dimension.InventSerialId : "",
                        Status = status ? dimension.InventStatusId : "",
                        LicensePlate = licensePlate ? dimension.LicensePlateId : "",
                        summary.PhysicalInvent,
                        summary.ReservPhysical,
                        AvailPhysical = blocked ? 0m : summary.PhysicalInvent - summary.ReservPhysical - summary.Picked,
                        summary.Ordered,
                        summary.OnOrder,
                        summary.ReservOrdered,
                    };

        var grouped = await lines
            .GroupBy(x => new { x.ItemId, x.Site, x.Warehouse, x.Location, x.Batch, x.Serial, x.Status, x.LicensePlate })
            .Select(g => new
            {
                g.Key,
                PhysicalInvent = g.Sum(x => x.PhysicalInvent),
                ReservPhysical = g.Sum(x => x.ReservPhysical),
                AvailPhysical = g.Sum(x => x.AvailPhysical),
                Ordered = g.Sum(x => x.Ordered),
                OnOrder = g.Sum(x => x.OnOrder),
                ReservOrdered = g.Sum(x => x.ReservOrdered),
            })
            .Where(x => query.ClosedTransactions || x.PhysicalInvent != 0 || x.ReservPhysical != 0
                || x.Ordered != 0 || x.OnOrder != 0 || x.ReservOrdered != 0)
            .ToListAsync(ct);

        var itemIds = grouped.Select(x => x.Key.ItemId).Distinct().ToList();
        var items = await context.Set<ReleasedItem>().AsNoTracking()
            .Where(x => x.DataAreaId == companyId && itemIds.Contains(x.ItemId))
            .Select(x => new { x.ItemId, x.Name, x.NameAlias })
            .ToDictionaryAsync(x => x.ItemId, ct);
        var units = await context.Set<InventTableModule>().AsNoTracking()
            .Where(x => x.DataAreaId == companyId && itemIds.Contains(x.ItemId)
                && x.ModuleType == ModuleInventPurchSales.Inventory)
            .Select(x => new { x.ItemId, x.UnitId })
            .ToListAsync(ct);
        var unitByItem = units.GroupBy(x => x.ItemId).ToDictionary(g => g.Key, g => g.First().UnitId);

        return grouped
            .OrderBy(x => x.Key.ItemId, StringComparer.Ordinal).ThenBy(x => x.Key.Site, StringComparer.Ordinal)
            .ThenBy(x => x.Key.Warehouse, StringComparer.Ordinal).ThenBy(x => x.Key.Location, StringComparer.Ordinal)
            .ThenBy(x => x.Key.Batch, StringComparer.Ordinal).ThenBy(x => x.Key.Serial, StringComparer.Ordinal)
            .Select(x =>
            {
                items.TryGetValue(x.Key.ItemId, out var item);
                return new InventOnHandListRowDto
                {
                    Id = string.Join('|', x.Key.ItemId, x.Key.Site, x.Key.Warehouse, x.Key.Location,
                        x.Key.Batch, x.Key.Serial, x.Key.Status, x.Key.LicensePlate),
                    ItemNumber = x.Key.ItemId,
                    ProductName = item?.Name ?? string.Empty,
                    SearchName = item?.NameAlias ?? string.Empty,
                    Site = x.Key.Site,
                    Warehouse = x.Key.Warehouse,
                    Location = x.Key.Location,
                    BatchNumber = x.Key.Batch,
                    SerialNumber = x.Key.Serial,
                    InventoryStatus = x.Key.Status,
                    LicensePlate = x.Key.LicensePlate,
                    PhysicalInventory = x.PhysicalInvent,
                    PhysicalReserved = x.ReservPhysical,
                    AvailablePhysical = x.AvailPhysical,
                    OrderedInTotal = x.Ordered,
                    OnOrder = x.OnOrder,
                    OrderedReserved = x.ReservOrdered,
                    // D365: available for reservation adds expected receipts to what is physically free;
                    // total available also takes the open issues away.
                    AvailableForReservation = x.AvailPhysical + x.Ordered - x.ReservOrdered,
                    TotalAvailable = x.AvailPhysical + x.Ordered - x.OnOrder - x.ReservOrdered,
                    InventoryUnit = unitByItem.GetValueOrDefault(x.Key.ItemId) ?? string.Empty,
                    ProductIdentification = x.Key.ItemId,
                };
            })
            .ToList();
    }

    private IQueryable<InventOnHandDto> Query(string companyId, string? itemId, string? itemGroupId,
        string? siteId, string? warehouseId, bool includeZero)
    {
        itemId = itemId?.Trim();
        itemGroupId = itemGroupId?.Trim();
        siteId = siteId?.Trim();
        warehouseId = warehouseId?.Trim();
        return from summary in unitOfWork.Context.Set<InventSum>().AsNoTracking()
                      join item in unitOfWork.Context.Set<ReleasedItem>().AsNoTracking()
                          on new { summary.DataAreaId, summary.ItemId }
                          equals new { item.DataAreaId, item.ItemId }
                      join dimension in unitOfWork.Context.Set<InventDim>().AsNoTracking()
                          on new { summary.DataAreaId, summary.InventDimId }
                          equals new { dimension.DataAreaId, dimension.InventDimId }
                      where summary.DataAreaId == companyId
                          && (itemId == null || itemId == "" || summary.ItemId == itemId)
                          && (itemGroupId == null || itemGroupId == "" || unitOfWork.Context.Set<InventItemGroupItem>()
                              .Any(assignment => assignment.ItemDataAreaId == companyId && assignment.ItemGroupDataAreaId == companyId
                                  && assignment.ItemId == summary.ItemId && assignment.ItemGroupId == itemGroupId))
                          && (siteId == null || siteId == "" || dimension.InventSiteId == siteId)
                          && (warehouseId == null || warehouseId == "" || dimension.InventLocationId == warehouseId)
                          && (includeZero || summary.PhysicalInvent != 0 || summary.ReservPhysical != 0
                              || summary.Ordered != 0 || summary.OnOrder != 0 || summary.ReservOrdered != 0
                              || summary.PostedValue != 0 || summary.PhysicalValue != 0)
                      orderby summary.ItemId, dimension.InventSiteId, dimension.InventLocationId, summary.RecId
                      select new InventOnHandDto
                      {
                          Id = summary.RecId.ToString(CultureInfo.InvariantCulture),
                          RecId = summary.RecId,
                          ItemNumber = summary.ItemId,
                          ProductName = item.Name,
                          InventoryUnit = unitOfWork.Context.Set<InventTableModule>()
                              .Where(module => module.DataAreaId == companyId && module.ItemId == summary.ItemId
                                  && module.ModuleType == ModuleInventPurchSales.Inventory)
                              .Select(module => module.UnitId).FirstOrDefault() ?? string.Empty,
                          InventDimId = summary.InventDimId,
                          Site = dimension.InventSiteId,
                          Warehouse = dimension.InventLocationId,
                          InventoryStatusId = dimension.InventStatusId,
                          InventoryStatusBlocked = unitOfWork.Context.Set<WHSInventStatus>().Any(status =>
                              status.DataAreaId == companyId && status.InventStatusId == dimension.InventStatusId &&
                              status.InventStatusBlocking == NoYes.Yes),
                          PhysicalInventory = summary.PhysicalInvent,
                          PhysicalReserved = summary.ReservPhysical,
                          AvailablePhysical = unitOfWork.Context.Set<WHSInventStatus>().Any(status =>
                              status.DataAreaId == companyId && status.InventStatusId == dimension.InventStatusId &&
                              status.InventStatusBlocking == NoYes.Yes) ? 0m : summary.PhysicalInvent - summary.ReservPhysical - summary.Picked,
                          OrderedReceipts = summary.Ordered,
                          OrderedIssues = summary.OnOrder,
                          AvailableOrdered = unitOfWork.Context.Set<WHSInventStatus>().Any(status =>
                              status.DataAreaId == companyId && status.InventStatusId == dimension.InventStatusId &&
                              status.InventStatusBlocking == NoYes.Yes) ? 0m :
                                  summary.PhysicalInvent - summary.ReservPhysical - summary.Picked + summary.Ordered - summary.OnOrder - summary.ReservOrdered,
                          PostedValue = summary.PostedValue,
                          PhysicalValue = summary.PhysicalValue,
                      };
    }
}
