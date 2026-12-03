using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.AccountsReceivable.Invoice;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Foundation.Currency;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable.Confirm;

/// <summary>
/// Sales order totals (discounts, charges, tax) and the customer's unbilled sales exposure in the
/// accounting currency. Shared by sales order confirmation and Credit limit management.
/// </summary>
internal sealed class SalesOrderTotals(DbContext db)
{
    public sealed record Calculation(decimal Gross, decimal LineDiscount, decimal MultiLineDiscount,
        decimal OrderDiscount, decimal Subtotal, decimal Charges, decimal Tax, decimal Total,
        Dictionary<long, decimal> LineTax, Dictionary<long, decimal> LineOrderDiscount,
        Dictionary<long, decimal> LineCharges);

    public async Task<Calculation> CalculateAsync(SalesTable order, List<SalesLine> lines, CancellationToken ct)
    {
        var lineIds = lines.Select(x => x.RecId).ToList();
        var charges = await db.Set<MarkupTrans>().AsNoTracking()
            .Where(x => x.DataAreaId == order.DataAreaId && !x.IsDeleted
                && (x.ModuleType == MarkupModuleType.Customer || x.ModuleType == MarkupModuleType.Sales)
                && ((x.TransRecId == order.RecId && (x.TransTableId == FinanceTableNumbers.SalesTable || x.TransTableId == FinanceTableNumbers.Unspecified))
                    || (lineIds.Contains(x.TransRecId) && x.TransTableId == FinanceTableNumbers.SalesLine)))
            .ToListAsync(ct);
        var groupIds = lines.Select(x => x.TaxGroup).Concat(charges.Select(x => x.TaxGroup)).Where(x => x != "").Distinct().ToList();
        var itemGroupIds = lines.Select(x => x.TaxItemGroup).Concat(charges.Select(x => x.TaxItemGroup)).Where(x => x != "").Distinct().ToList();
        var groupRows = await db.Set<TaxGroupData>().AsNoTracking()
            .Where(x => x.DataAreaId == order.DataAreaId && groupIds.Contains(x.TaxGroup)).ToListAsync(ct);
        var itemRows = await db.Set<TaxOnItem>().AsNoTracking()
            .Where(x => x.DataAreaId == order.DataAreaId && itemGroupIds.Contains(x.TaxItemGroup)).ToListAsync(ct);
        var codes = groupRows.Select(x => x.TaxCode).Intersect(itemRows.Select(x => x.TaxCode)).Distinct().ToList();
        var rates = await db.Set<TaxData>().AsNoTracking()
            .Where(x => x.DataAreaId == order.DataAreaId && codes.Contains(x.TaxCode)).ToListAsync(ct);
        var modules = await db.Set<InventTableModule>().AsNoTracking()
            .Where(x => x.DataAreaId == order.DataAreaId && x.ModuleType == ModuleInventPurchSales.Sales
                && lines.Select(line => line.ItemId).Contains(x.ItemId)).ToListAsync(ct);
        var eligible = lines.Where(x => modules.Any(m => m.ItemId == x.ItemId && m.EndDisc == NoYes.Yes))
            .Select(x => x.RecId).ToHashSet();
        var eligibleNet = lines.Where(x => eligible.Contains(x.RecId))
            .Sum(x => Math.Max(0m, x.LineAmount - x.LineDisc - x.MultiLnDisc));
        var orderDiscount = eligibleNet * order.DiscPercent / 100m;
        decimal tax = 0, lineTaxTotal = 0, chargeTotal = lines.Sum(x => x.SalesMarkup);
        var lineTax = new Dictionary<long, decimal>();
        var lineDiscount = new Dictionary<long, decimal>();
        var lineCharges = new Dictionary<long, decimal>();
        decimal Rate(string group, string itemGroup)
        {
            var applicable = groupRows.Where(x => x.TaxGroup == group && x.ExemptTax != NoYes.Yes)
                .Select(x => x.TaxCode)
                .Intersect(itemRows.Where(x => x.TaxItemGroup == itemGroup).Select(x => x.TaxCode));
            return applicable.Distinct().Sum(code => rates.Where(x => x.TaxCode == code
                    && (x.TaxFromDate == default || x.TaxFromDate.Date <= order.OrderDate.Date)
                    && (x.TaxToDate == default || x.TaxToDate.Date >= order.OrderDate.Date))
                .OrderByDescending(x => x.TaxFromDate).FirstOrDefault()?.TaxValue ?? 0m);
        }
        decimal Tax(decimal amount, decimal rate) => order.InclTax && rate > 0
            ? amount * rate / (100m + rate) : amount * rate / 100m;
        foreach (var line in lines)
        {
            var net = Math.Max(0m, line.LineAmount - line.LineDisc - line.MultiLnDisc);
            var allocated = eligible.Contains(line.RecId) && eligibleNet > 0 ? orderDiscount * net / eligibleNet : 0m;
            lineDiscount[line.RecId] = allocated;
            var amount = Tax(Math.Max(0m, net - allocated), Rate(line.TaxGroup, line.TaxItemGroup));
            lineTax[line.RecId] = amount;
            tax += amount;
            lineTaxTotal += amount;
        }
        foreach (var charge in charges)
        {
            var amount = charge.MarkupCategory == MarkupCategory.Fixed && charge.CalculatedAmount == 0m
                ? charge.Value : charge.CalculatedAmount;
            var chargeTax = Tax(amount, Rate(charge.TaxGroup, charge.TaxItemGroup));
            var netCharge = amount - (order.InclTax ? chargeTax : 0m);
            chargeTotal += netCharge;
            tax += chargeTax;
            if (charge.TransTableId == FinanceTableNumbers.SalesLine)
                lineCharges[charge.TransRecId] = lineCharges.GetValueOrDefault(charge.TransRecId) + netCharge;
        }
        var gross = lines.Sum(x => x.LineAmount);
        var lineDisc = lines.Sum(x => x.LineDisc);
        var multiDisc = lines.Sum(x => x.MultiLnDisc);
        var subtotal = gross - lineDisc - multiDisc - orderDiscount - (order.InclTax ? lineTaxTotal : 0m);
        return new Calculation(gross, lineDisc, multiDisc, orderDiscount, subtotal,
            chargeTotal, tax, subtotal + chargeTotal + tax, lineTax, lineDiscount, lineCharges);
    }


    public async Task<decimal> UnbilledExposureAsync(string area, string account, bool includeOpenOrders,
        DateTime confirmationDate, CancellationToken ct)
    {
        var openLines = await (
            from header in db.Set<SalesTable>().AsNoTracking()
            join line in db.Set<SalesLine>().AsNoTracking()
                on new { header.DataAreaId, header.SalesId } equals new { line.DataAreaId, line.SalesId }
            where header.DataAreaId == area
                && (header.CustAccount == account || header.InvoiceAccount == account)
                && (header.SalesStatus == SalesStatus.Backorder || header.SalesStatus == SalesStatus.Delivered)
                && (line.SalesStatus == SalesStatus.Backorder || line.SalesStatus == SalesStatus.Delivered)
                && line.RemainSalesFinancial > 0
                && (includeOpenOrders || (line.StockedProduct == NoYes.Yes
                    && line.RemainSalesFinancial > line.RemainSalesPhysical))
            select new { Order = header, Line = line }).ToListAsync(ct);
        if (openLines.Count == 0)
            return 0m;

        var ledger = await db.Set<Ledger>().AsNoTracking().SingleOrDefaultAsync(x => x.DataAreaId == area, ct);
        if (ledger == null || string.IsNullOrWhiteSpace(ledger.AccountingCurrency))
            throw new SubledgerPostingException("A ledger accounting currency is required to check unbilled sales exposure.");

        var converter = new LedgerCurrencyConverter(db);
        var charges = new SalesChargePosting(db);
        decimal exposure = 0;
        foreach (var group in openLines.GroupBy(x => x.Order.RecId))
        {
            var order = group.First().Order;
            var lines = await db.Set<SalesLine>().AsNoTracking()
                .Where(x => x.DataAreaId == area && x.SalesId == order.SalesId && x.SalesStatus != SalesStatus.Canceled)
                .ToListAsync(ct);
            var totals = await CalculateAsync(order, lines, ct);
            decimal orderExposure = await charges.UnpostedCustomerTotalAsync(area, order, confirmationDate, ct);
            foreach (var row in group)
            {
                var line = row.Line;
                if (line.SalesQty <= 0 || line.RemainSalesPhysical < 0
                    || line.RemainSalesFinancial > line.SalesQty || line.RemainSalesPhysical > line.RemainSalesFinancial)
                    throw new SubledgerPostingException("Unbilled sales exposure requires valid remaining sales quantities.");

                var quantity = includeOpenOrders ? line.RemainSalesFinancial
                    : line.RemainSalesFinancial - line.RemainSalesPhysical;
                var net = line.LineAmount - line.LineDisc - line.MultiLnDisc - totals.LineOrderDiscount[line.RecId];
                var gross = net + (order.InclTax ? 0m : totals.LineTax[line.RecId]);
                orderExposure += gross * quantity / line.SalesQty;
            }
            if (!string.Equals(order.CurrencyCode, ledger.AccountingCurrency, StringComparison.OrdinalIgnoreCase))
            {
                try
                {
                    orderExposure = await converter.ConvertAsync(area, orderExposure, order.CurrencyCode,
                        ledger.AccountingCurrency, ledger.DefaultExchangeRateType, confirmationDate, ct);
                }
                catch (InvalidOperationException ex)
                {
                    throw new SubledgerPostingException(ex.Message);
                }
            }
            exposure += orderExposure;
        }
        return exposure;
    }
}
