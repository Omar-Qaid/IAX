using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable;

public sealed class SalesOrderDiscountService : ISalesOrderDiscountService
{
    private readonly IUnitOfWork _dbContext;
    private readonly ICompanyExecutionContext _company;

    public SalesOrderDiscountService(IUnitOfWork dbContext, ICompanyExecutionContext company)
    {
        _dbContext = dbContext;
        _company = company;
    }

    public async Task<SalesDiscountRecalculationResult> RecalculateAsync(long recId, CancellationToken cancellationToken)
    {
        return await _dbContext.Context.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
        await using var transaction = await _dbContext.Context.Database.BeginTransactionAsync(
            System.Data.IsolationLevel.Serializable, cancellationToken);
        var order = await _dbContext.Context.Set<SalesTable>()
            .FirstOrDefaultAsync(row => row.RecId == recId, cancellationToken);
        if (order == null || !string.Equals(order.DataAreaId, _company.GetDataAreaId(), StringComparison.OrdinalIgnoreCase))
            return new SalesDiscountRecalculationResult(SalesDiscountRecalculationStatus.NotFound);
        if (order.SalesStatus != SalesStatus.Backorder)
            return new SalesDiscountRecalculationResult(SalesDiscountRecalculationStatus.NotOpen);

        var parameters = await _dbContext.Context.Set<CustParameters>().AsNoTracking()
            .Where(row => row.DataAreaId == order.DataAreaId)
            .OrderBy(row => row.Key)
            .FirstOrDefaultAsync(cancellationToken);
        var lines = await _dbContext.Context.Set<SalesLine>()
            .Where(line => line.SalesId == order.SalesId && line.DataAreaId == order.DataAreaId
                && line.SalesStatus == SalesStatus.Backorder)
            .ToListAsync(cancellationToken);
        var modules = await _dbContext.Context.Set<InventTableModule>().AsNoTracking()
            .Where(module => module.DataAreaId == order.DataAreaId && module.ModuleType == ModuleInventPurchSales.Sales
                && lines.Select(line => line.ItemId).Contains(module.ItemId))
            .ToListAsync(cancellationToken);
        // D365 multiline discount: lines whose items share a multiline discount group are summed,
        // and the agreement found for the total quantity applies to each of those lines.
        if (parameters?.PriceDiscSearchMultilineDisc != NoYes.No)
        {
            var grouped = lines
                .Select(line => (Line: line, Group: modules.FirstOrDefault(row => row.ItemId == line.ItemId)?.MultiLineDisc ?? string.Empty))
                .Where(x => x.Group.Length > 0)
                .GroupBy(x => x.Group);
            foreach (var group in grouped)
            {
                var agreement = await FindSalesDiscountAsync(order, string.Empty, group.Key,
                    group.Sum(x => x.Line.SalesQty), string.Empty, null,
                    PriceType.MultilineDiscSales, order.MultiLineDisc, cancellationToken);
                foreach (var (line, _) in group)
                {
                    var gross = Math.Max(0m, line.LineAmount);
                    var percent = Math.Clamp(agreement?.Percent1 ?? 0m, 0m, 100m);
                    var discount = agreement == null ? 0m
                        : percent > 0m ? gross * percent / 100m
                        : Math.Min(gross, Math.Max(0m, agreement.Amount * line.SalesQty));
                    line.MultiLnDisc = Math.Min(gross, decimal.Round(discount, 2, MidpointRounding.AwayFromZero));
                    line.MultiLnPercent = gross > 0m
                        ? decimal.Round(line.MultiLnDisc / gross * 100m, 4, MidpointRounding.AwayFromZero) : 0m;
                }
            }
        }

        if (parameters?.PriceDiscSearchLineDisc != NoYes.No)
        {
            foreach (var line in lines)
            {
                var module = modules.FirstOrDefault(row => row.ItemId == line.ItemId);
                if (module == null) continue;
                var agreement = await FindSalesDiscountAsync(order, line.ItemId, module.LineDisc,
                    line.SalesQty, line.SalesUnit, line.InventDimId,
                    PriceType.LineDiscSales, order.LineDisc, cancellationToken);
                var gross = Math.Max(0m, line.LineAmount);
                var availableForLineDiscount = Math.Max(0m, gross - Math.Max(0m, line.MultiLnDisc));
                if (agreement == null)
                {
                    line.LineDisc = 0m;
                    line.LinePercent = 0m;
                    continue;
                }

                var discountPercent = Math.Clamp(agreement.Percent1, 0m, 100m);
                var discount = discountPercent > 0m
                    ? gross * discountPercent / 100m
                    : Math.Min(gross, Math.Max(0m, agreement.Amount * line.SalesQty));
                line.LineDisc = Math.Min(availableForLineDiscount,
                    decimal.Round(discount, 2, MidpointRounding.AwayFromZero));
                line.LinePercent = gross > 0m
                    ? decimal.Round(line.LineDisc / gross * 100m, 4, MidpointRounding.AwayFromZero)
                    : 0m;
            }
        }

        if (parameters?.PriceDiscSearchTotalDisc != NoYes.No)
        {
            var eligibleNet = lines.Where(line => modules.Any(module => module.ItemId == line.ItemId && module.EndDisc == NoYes.Yes))
                .Sum(line => Math.Max(0m, line.LineAmount - line.LineDisc - line.MultiLnDisc));
            var agreement = eligibleNet > 0m
                ? await FindSalesDiscountAsync(order, string.Empty, string.Empty, eligibleNet, string.Empty,
                    null, PriceType.EndDiscSales, order.EndDisc, cancellationToken)
                : null;
            order.DiscPercent = Math.Clamp(agreement?.Percent1 ?? 0m, 0m, 100m);
        }

        _dbContext.Context.ChangeTracker.DetectChanges();
        var discountChanged = _dbContext.Context.Entry(order).Properties.Any(property => property.IsModified)
            || lines.Any(line => _dbContext.Context.Entry(line).Properties.Any(property => property.IsModified));
        if (discountChanged && order.DocumentStatus == DocumentStatus.Confirmation)
            order.DocumentStatus = DocumentStatus.None;
        await _dbContext.CompleteAsync(cancellationToken);
        await SalesOrderChargeRefresh.RefreshAsync(_dbContext.Context, order, cancellationToken);
        await _dbContext.CompleteAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new SalesDiscountRecalculationResult(SalesDiscountRecalculationStatus.Recalculated,
            lines.Count, lines.Sum(line => line.LineDisc), lines.Sum(line => line.MultiLnDisc), order.DiscPercent);
        });
    }

    private async Task<PriceDiscTable?> FindSalesDiscountAsync(SalesTable order,
        string itemId, string itemGroup, decimal qualifier, string unitId, string? inventDimId,
        PriceType relation, string customerGroup, CancellationToken cancellationToken)
    {
        var pricingDate = order.OrderDate == default ? DateTime.UtcNow.Date : order.OrderDate.Date;
        var rows = await _dbContext.Context.Set<PriceDiscTable>().AsNoTracking()
            .Where(row => row.DataAreaId == order.DataAreaId
                && row.Module == ModuleInventCustVend.Cust
                && row.Relation == relation
                && (row.Currency == order.CurrencyCode || row.GenericCurrency != 0)
                && (string.IsNullOrEmpty(unitId) || row.UnitId == unitId || row.UnitAppliesToAll != 0)
                && (string.IsNullOrEmpty(row.InventDimId) || row.InventDimId == inventDimId)
                && (row.FromDate == default || row.FromDate.Date <= pricingDate)
                && (row.ToDate == default || row.ToDate.Date >= pricingDate)
                && (row.QuantityAmountFrom <= 0 || row.QuantityAmountFrom <= qualifier)
                && (row.QuantityAmountTo <= 0 || row.QuantityAmountTo >= qualifier))
            .ToListAsync(cancellationToken);

        return rows
            .Where(row => row.AccountCode == PriceDiscPartyCodeType.All
                || (row.AccountCode == PriceDiscPartyCodeType.Table && row.AccountRelation == order.CustAccount)
                || (row.AccountCode == PriceDiscPartyCodeType.GroupId
                    && !string.IsNullOrWhiteSpace(customerGroup)
                    && row.AccountRelation == customerGroup))
            .Where(row => row.ItemCode == PriceDiscProductCodeType.All
                || (row.ItemCode == PriceDiscProductCodeType.Table && !string.IsNullOrWhiteSpace(itemId)
                    && row.ItemRelation == itemId)
                || (row.ItemCode == PriceDiscProductCodeType.GroupId
                    && !string.IsNullOrWhiteSpace(itemGroup)
                    && row.ItemRelation == itemGroup))
            .OrderByDescending(row => row.AccountCode == PriceDiscPartyCodeType.Table ? 3
                : row.AccountCode == PriceDiscPartyCodeType.GroupId ? 2 : 1)
            .ThenByDescending(row => row.ItemCode == PriceDiscProductCodeType.Table ? 3
                : row.ItemCode == PriceDiscProductCodeType.GroupId ? 2 : 1)
            .ThenByDescending(row => !string.IsNullOrEmpty(row.InventDimId))
            .ThenByDescending(row => row.QuantityAmountFrom)
            .ThenByDescending(row => row.FromDate)
            .FirstOrDefault();
    }

}
