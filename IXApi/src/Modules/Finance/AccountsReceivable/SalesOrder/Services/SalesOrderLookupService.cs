using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable;

public sealed class SalesOrderLookupService : ISalesOrderLookupService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ICompanyExecutionContext _company;

    public SalesOrderLookupService(IUnitOfWork unitOfWork, ICompanyExecutionContext company)
    {
        _unitOfWork = unitOfWork;
        _company = company;
    }

    public async Task<object> UnitsAsync(string? search = null, int pageNumber = 1, int pageSize = 25, CancellationToken cancellationToken = default)
    {
        pageNumber = Math.Max(1, pageNumber);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var query = _unitOfWork.Context.Set<UnitOfMeasure>().AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search)) query = query.Where(unit => unit.Symbol.Contains(search));
        var totalRecords = await query.CountAsync(cancellationToken);
        var data = await query.OrderBy(unit => unit.Symbol).Skip((pageNumber - 1) * pageSize).Take(pageSize)
            .Select(unit => new { symbol = unit.Symbol }).ToListAsync(cancellationToken);
        return (new { data, pageNumber, totalRecords, totalPages = (int)Math.Ceiling((double)totalRecords / pageSize) });
    }

    public async Task<object> ItemsAsync(string? search = null, int pageNumber = 1, int pageSize = 25, CancellationToken cancellationToken = default,
        string? sortBy = null, bool sortDescending = false)
    {
        pageNumber = Math.Max(1, pageNumber);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var query = _unitOfWork.Context.Set<InventTable>().AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(item => item.ItemId.Contains(search) || item.NameAlias.Contains(search) || item.Name.Contains(search));
        var totalRecords = await query.CountAsync(cancellationToken);
        // The lookup column the user sorted by, on the server so every page follows the same order.
        var groupArea = _company.GetDataAreaId();
        IOrderedQueryable<InventTable> ordered = (sortBy ?? string.Empty).ToLowerInvariant() switch
        {
            "searchname" or "name" => sortDescending ? query.OrderByDescending(item => item.NameAlias) : query.OrderBy(item => item.NameAlias),
            "productname" => sortDescending ? query.OrderByDescending(item => item.Name) : query.OrderBy(item => item.Name),
            "itemtype" => sortDescending ? query.OrderByDescending(item => item.ItemType) : query.OrderBy(item => item.ItemType),
            "itemgroup" => sortDescending
                ? query.OrderByDescending(item => _unitOfWork.Context.Set<InventItemGroupItem>()
                    .Where(row => row.DataAreaId == groupArea && row.ItemId == item.ItemId).Select(row => row.ItemGroupId).FirstOrDefault())
                : query.OrderBy(item => _unitOfWork.Context.Set<InventItemGroupItem>()
                    .Where(row => row.DataAreaId == groupArea && row.ItemId == item.ItemId).Select(row => row.ItemGroupId).FirstOrDefault()),
            _ => sortDescending ? query.OrderByDescending(item => item.ItemId) : query.OrderBy(item => item.ItemId),
        };
        var items = await ordered.ThenBy(item => item.ItemId).Skip((pageNumber - 1) * pageSize).Take(pageSize)
            .ToListAsync(cancellationToken);
        var itemIds = items.Select(item => item.ItemId).ToList();
        var modules = await _unitOfWork.Context.Set<InventTableModule>().AsNoTracking()
            .Where(module => itemIds.Contains(module.ItemId) && module.ModuleType == ModuleInventPurchSales.Sales).ToListAsync(cancellationToken);
        // D365 released products lookup columns: search name, product name and item group.
        var area = _company.GetDataAreaId();
        var productIds = items.Select(item => item.Product).Where(id => id > 0).Distinct().ToList();
        var productNames = (await _unitOfWork.Context.Set<IAX.IXApi.Modules.Finance.Inventory.InventTable.EcoResProductTranslation>().AsNoTracking()
                .Where(row => productIds.Contains(row.Product)).Select(row => new { row.Product, row.Name }).ToListAsync(cancellationToken))
            .GroupBy(row => row.Product).ToDictionary(group => group.Key, group => group.First().Name);
        var itemGroups = (await _unitOfWork.Context.Set<InventItemGroupItem>().AsNoTracking()
                .Where(row => row.DataAreaId == area && itemIds.Contains(row.ItemId)).Select(row => new { row.ItemId, row.ItemGroupId })
                .ToListAsync(cancellationToken))
            .GroupBy(row => row.ItemId).ToDictionary(group => group.Key, group => group.First().ItemGroupId);
        var data = items.Select(item => {
            var module = modules.FirstOrDefault(row => row.ItemId == item.ItemId);
            return new { itemNumber = item.ItemId, name = item.NameAlias, searchName = item.NameAlias,
                productName = !string.IsNullOrWhiteSpace(item.Name) ? item.Name : productNames.GetValueOrDefault(item.Product) ?? string.Empty,
                itemGroup = itemGroups.GetValueOrDefault(item.ItemId) ?? string.Empty,
                itemType = item.ItemType.ToString(),
                unit = module?.UnitId ?? string.Empty, unitPrice = module == null ? 0 : module.Price / (module.PriceUnit > 0 ? module.PriceUnit : 1) };
        }).ToList();
        return (new { data, pageNumber, totalRecords, totalPages = (int)Math.Ceiling((double)totalRecords / pageSize) });
    }

    public async Task<object> InventoryDimensionsAsync(CancellationToken cancellationToken = default)
    {
        var dataAreaId = _company.GetDataAreaId();
        var sites = await _unitOfWork.Context.Set<InventSite>().AsNoTracking()
            .Where(site => site.DataAreaId == dataAreaId)
            .OrderBy(site => site.SiteId)
            .Select(site => new { id = site.SiteId, code = site.SiteId, name = site.Name })
            .ToListAsync(cancellationToken);
        var warehouses = await _unitOfWork.Context.Set<InventLocation>().AsNoTracking()
            .Where(location => location.DataAreaId == dataAreaId)
            .OrderBy(location => location.InventLocationId)
            .Select(location => new {
                id = location.InventLocationId,
                code = location.InventLocationId,
                name = location.Name,
                siteId = location.InventSiteId
            })
            .ToListAsync(cancellationToken);
        return (new { sites, warehouses });
    }

    public async Task<object> TaxGroupsAsync(CancellationToken cancellationToken = default)
    {
        var salesTaxGroups = await _unitOfWork.Context.Set<TaxGroupHeading>().AsNoTracking()
            .OrderBy(group => group.TaxGroup)
            .Select(group => new {
                id = group.TaxGroup,
                code = group.TaxGroup,
                name = group.TaxGroupName
            })
            .ToListAsync(cancellationToken);
        var itemSalesTaxGroups = await _unitOfWork.Context.Set<TaxItemGroupHeading>().AsNoTracking()
            .OrderBy(group => group.TaxItemGroup)
            .Select(group => new {
                id = group.TaxItemGroup,
                code = group.TaxItemGroup,
                name = group.Name
            })
            .ToListAsync(cancellationToken);
        return (new { salesTaxGroups, itemSalesTaxGroups });
    }

    public async Task<object> LedgerDimensionsAsync(string? search = null, int pageNumber = 1,
        int pageSize = 50, CancellationToken cancellationToken = default)
    {
        pageNumber = Math.Max(1, pageNumber);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var dataAreaId = _company.GetDataAreaId();
        var query = _unitOfWork.Context.Set<DimensionAttributeValueCombination>().AsNoTracking()
            .Where(row => row.DataAreaId == dataAreaId && row.MainAccountValue != string.Empty);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(row => row.MainAccountValue.Contains(term) || row.DisplayValue.Contains(term));
        }
        var totalRecords = await query.CountAsync(cancellationToken);
        var dimensions = await query
            .OrderBy(row => row.MainAccountValue)
            .ThenBy(row => row.RecId)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(row => new { id = row.RecId, code = row.MainAccountValue, name = row.DisplayValue })
            .ToListAsync(cancellationToken);
        return (new
        {
            data = dimensions,
            pageNumber,
            totalRecords,
            totalPages = (int)Math.Ceiling((double)totalRecords / pageSize)
        });
    }
    public async Task<object> ReturnLotsAsync(string itemNumber, string? search = null,
        int pageNumber = 1, int pageSize = 50,
        CancellationToken cancellationToken = default)
    {
        pageNumber = Math.Max(1, pageNumber);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var dataAreaId = _company.GetDataAreaId();
        var query = _unitOfWork.Context.Set<InventTransOrigin>().AsNoTracking()
            .Where(origin => origin.DataAreaId == dataAreaId && origin.ItemId == itemNumber
                && _unitOfWork.Context.Set<InventTrans>().Any(transaction =>
                    transaction.DataAreaId == dataAreaId && transaction.InventTransOrigin == origin.RecId));
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(origin => origin.InventTransId.Contains(term)
                || origin.ReferenceId.Contains(term));
        }

        var totalRecords = await query.CountAsync(cancellationToken);
        var lots = await query.OrderByDescending(origin => origin.RecId)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(origin => new { id = origin.InventTransId, code = origin.InventTransId,
                name = origin.ReferenceId })
            .ToListAsync(cancellationToken);
        return (new
        {
            data = lots,
            pageNumber,
            totalRecords,
            totalPages = (int)Math.Ceiling((double)totalRecords / pageSize)
        });
    }

    public async Task<object> BatchNumbersAsync(string itemNumber, string? search = null,
        int pageNumber = 1, int pageSize = 50, CancellationToken cancellationToken = default)
    {
        pageNumber = Math.Max(1, pageNumber);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var dataAreaId = _company.GetDataAreaId();
        var query = _unitOfWork.Context.Set<InventBatch>().AsNoTracking()
            .Where(batch => batch.DataAreaId == dataAreaId && batch.ItemId == itemNumber);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(batch => batch.InventBatchId.Contains(term));
        }
        var totalRecords = await query.CountAsync(cancellationToken);
        var rows = await query.OrderBy(batch => batch.InventBatchId)
            .Skip((pageNumber - 1) * pageSize).Take(pageSize)
            .Select(batch => new { id = batch.InventBatchId, code = batch.InventBatchId, name = batch.InventBatchId })
            .ToListAsync(cancellationToken);
        return (new { data = rows, pageNumber, totalRecords,
            totalPages = (int)Math.Ceiling((double)totalRecords / pageSize) });
    }

    public async Task<object> SerialNumbersAsync(string itemNumber, string? search = null,
        int pageNumber = 1, int pageSize = 50, CancellationToken cancellationToken = default)
    {
        pageNumber = Math.Max(1, pageNumber);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var dataAreaId = _company.GetDataAreaId();
        var query = _unitOfWork.Context.Set<InventSerial>().AsNoTracking()
            .Where(serial => serial.DataAreaId == dataAreaId && serial.ItemId == itemNumber);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(serial => serial.InventSerialId.Contains(term));
        }
        var totalRecords = await query.CountAsync(cancellationToken);
        var rows = await query.OrderBy(serial => serial.InventSerialId)
            .Skip((pageNumber - 1) * pageSize).Take(pageSize)
            .Select(serial => new { id = serial.InventSerialId, code = serial.InventSerialId, name = serial.InventSerialId })
            .ToListAsync(cancellationToken);
        return (new { data = rows, pageNumber, totalRecords,
            totalPages = (int)Math.Ceiling((double)totalRecords / pageSize) });
    }
}
