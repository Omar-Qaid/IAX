using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable.SalesOrder;

/// <summary>
/// D365 Accounts receivable > Orders > Backorder lines: sales lines still to deliver (open order,
/// deliver remainder above zero) whose requested ship date falls on or before the backorder date.
/// Read only.
/// </summary>
public sealed class SalesLineBackOrderService(IUnitOfWork unitOfWork, ICurrentUserService currentUser) : ISalesLineBackOrderService
{
    private DbContext Db => unitOfWork.Context;

    public async Task<(IReadOnlyList<SalesLineBackOrderRow>? Rows, string? Error)> GetAsync(
        DateTime backorderDate, string? custAccount, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var date = backorderDate.Date;
        var lines = await (from line in Db.Set<SalesLine>().AsNoTracking()
                           join order in Db.Set<SalesTable>().AsNoTracking()
                               on new { line.DataAreaId, line.SalesId } equals new { order.DataAreaId, order.SalesId }
                           where line.DataAreaId == area && order.SalesStatus == SalesStatus.Backorder
                               && line.SalesStatus == SalesStatus.Backorder && line.RemainSalesPhysical > 0
                               && line.ShippingDateRequested.Date <= date
                               && (custAccount == null || custAccount == "" || line.CustAccount == custAccount)
                           orderby line.ShippingDateRequested, line.SalesId, line.LineNum
                           select new { line, order }).ToListAsync(ct);
        if (lines.Count == 0) return (Array.Empty<SalesLineBackOrderRow>(), null);

        var dimIds = lines.Select(x => x.line.InventDimId).Distinct().ToList();
        var dims = await Db.Set<InventDim>().AsNoTracking().Where(x => x.DataAreaId == area && dimIds.Contains(x.InventDimId))
            .ToDictionaryAsync(x => x.InventDimId, ct);
        var categoryIds = lines.Select(x => x.line.SalesCategory).Where(x => x > 0).Distinct().ToList();
        var categories = await Db.Set<EcoResCategory>().AsNoTracking().Where(x => categoryIds.Contains(x.RecId))
            .ToDictionaryAsync(x => x.RecId, x => x.Name, ct);
        // Status quantities from the line's inventory transactions (issues are negative).
        var transIds = lines.Select(x => x.line.InventTransId).Where(x => x != "").Distinct().ToList();
        var statuses = await (from origin in Db.Set<InventTransOrigin>().AsNoTracking()
                              join trans in Db.Set<InventTrans>().AsNoTracking() on origin.RecId equals trans.InventTransOrigin
                              where origin.DataAreaId == area && transIds.Contains(origin.InventTransId)
                              group trans by new { origin.InventTransId, trans.StatusIssue } into g
                              select new { g.Key.InventTransId, g.Key.StatusIssue, Qty = -g.Sum(x => x.Qty) }).ToListAsync(ct);
        decimal Status(string id, StatusIssue status) =>
            statuses.Where(x => x.InventTransId == id && x.StatusIssue == status).Sum(x => x.Qty);
        static DateTime? Date(DateTime value) => value == default || value.Year <= 1900 ? null : value;

        return (lines.Select(x =>
        {
            var dim = dims.GetValueOrDefault(x.line.InventDimId);
            var id = x.line.InventTransId;
            return new SalesLineBackOrderRow(
                x.line.RecId, x.line.SalesId, x.line.LineNum, x.line.ShippingDateRequested, Date(x.line.ShippingDateConfirmed),
                x.line.CustAccount, x.order.SalesName, x.line.ItemId, x.line.Name,
                categories.GetValueOrDefault(x.line.SalesCategory) ?? "",
                dim?.InventSiteId ?? "", dim?.InventLocationId ?? "", dim?.InventBatchId ?? "",
                x.line.RemainSalesPhysical, x.line.SalesUnit,
                x.line.RemainSalesPhysical, x.line.RemainSalesFinancial,
                Status(id, StatusIssue.Deducted), Status(id, StatusIssue.Sold), Status(id, StatusIssue.Picked),
                Status(id, StatusIssue.ReservPhysical), Status(id, StatusIssue.Ordered),
                x.order.Phone, x.order.Email, x.order.ContactPersonId, x.order.SalesStatus.ToString(),
                x.order.DocumentStatus.ToString(), x.order.SalesType?.ToString() ?? "", Date(x.order.Deadline));
        }).ToList(), null);
    }
}
