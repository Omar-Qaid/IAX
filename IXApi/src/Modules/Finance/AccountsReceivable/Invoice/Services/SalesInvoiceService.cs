using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Administration.NumberSequences;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable.Invoice;

/// <summary>
/// Sales invoice posting (CycleSalesorder.md Phase 8 / ARTables.md §8). Invoices delivered,
/// uninvoiced quantities only (packing-slip-based policy) and supports partial invoicing.
/// One voucher posts, from configuration:
///   Dr Customer summary (CustLedgerAccounts)                net + tax
///   Cr Sales revenue  (InventPosting SalesRevenue)          net
///   Cr Sales tax payable (TaxLedgerAccountGroup)            tax
///   Dr Cost of units invoiced (InventPosting SalesConsump)  COGS
///   Cr Inventory issue        (InventPosting SalesIssue)    COGS
/// and writes CustInvoiceJour/Trans, CustTrans + CustTransOpen, TaxTrans, Deducted -> Sold
/// inventory portions, and the line's financial remainders. COGS is the provisional running
/// average; the FIFO inventory close settles it to actual cost.
/// </summary>
public sealed class SalesInvoiceService : BaseService<CustInvoiceJour>, ISalesInvoiceService
{
    private readonly ICompanyExecutionContext _company;
    private readonly ISysNumberSequenceService _numbers;

    private DbContext Db => _unitOfWork.Context;

    public SalesInvoiceService(
        IUnitOfWork unitOfWork,
        ICurrentUserService currentUser,
        ICompanyExecutionContext company,
        ISysNumberSequenceService numbers)
        : base(unitOfWork, currentUser)
    {
        _company = company;
        _numbers = numbers;
    }

    public SalesInvoiceService(
        IUnitOfWork unitOfWork,
        ICompanyExecutionContext company,
        ISysNumberSequenceService numbers)
        : this(unitOfWork, new NullCurrentUserService(company), company, numbers)
    {
    }

    private sealed class NullCurrentUserService(ICompanyExecutionContext company) : ICurrentUserService
    {
        public string GetCurrentUserId() => string.Empty;
        public string GetOwnerAccountId() => string.Empty;
        public string GetDataAreaId() => company.GetDataAreaId();
    }

    public async Task<SalesInvoiceResult> ListCustomerLinesAsync(string accountNum, CancellationToken ct)
    {
        var area = _company.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return new(400, null, "A company must be selected.");
        if (string.IsNullOrWhiteSpace(accountNum)) return new(400, null, "A customer account is required.");
        var account = accountNum.Trim();
        var customer = await Db.Set<CustTable>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.AccountNum == account)
            .Select(x => new { x.Party }).SingleOrDefaultAsync(ct);
        if (customer == null) return new(404, null, "Customer not found in the selected company.");
        var customerName = await Db.Set<DirPartyTable>().AsNoTracking()
            .Where(x => x.RecId == customer.Party).Select(x => x.Name).FirstOrDefaultAsync(ct);
        var lines = await (from line in Db.Set<CustInvoiceTrans>().AsNoTracking()
            where line.DataAreaId == area
            join journal in Db.Set<CustInvoiceJour>().AsNoTracking()
                .Where(x => x.DataAreaId == area && x.OrderAccount == account && x.Proforma == NoYes.No)
                on line.ParentRecId equals journal.RecId
            join dim in Db.Set<DimensionAttributeValueSet>().Where(x => x.DataAreaId == area)
                on line.DefaultDimension equals dim.RecId into dimensions
            from dimension in dimensions.DefaultIfEmpty()
            join combination in Db.Set<DimensionAttributeValueCombination>().Where(x => x.DataAreaId == area)
                on line.LedgerDimension equals combination.RecId into combinations
            from ledger in combinations.DefaultIfEmpty()
            orderby line.InvoiceDate descending, line.RecId descending
            select new CustSalesLineDto
            {
                    RecId = line.RecId, CustomerAccount = journal.OrderAccount,
                    InvoiceId = line.InvoiceId,
                    SalesId = line.SalesId,
                    OrigSalesId = line.OrigSalesId,
                    ItemId = line.ItemId,
                    Name = line.Name,
                    LineHeader = line.LineHeader,
                    SalesUnit = line.SalesUnit,
                    CurrencyCode = line.CurrencyCode,
                    SalesGroup = line.SalesGroup,
                    TaxGroup = line.TaxGroup,
                    TaxItemGroup = line.TaxItemGroup,
                    TaxWriteCode = line.TaxWriteCode,
                    LineNum = line.LineNum,
                    Qty = line.Qty,
                    QtyPhysical = line.QtyPhysical,
                    InventQty = line.InventQty,
                    Remain = line.Remain,
                    RemainBefore = line.RemainBefore,
                    Weight = line.Weight,
                    PriceUnit = line.PriceUnit,
                    SalesPrice = line.SalesPrice,
                    SalesMarkup = line.SalesMarkup,
                    LineAmount = line.LineAmount,
                    LineDisc = line.LineDisc,
                    LinePercent = line.LinePercent,
                    DiscPercent = line.DiscPercent,
                    DiscAmount = line.DiscAmount,
                    MultiLnDisc = line.MultiLnDisc,
                    MultiLnPercent = line.MultiLnPercent,
                    SumLineDisc = line.SumLineDisc,
                    CommissAmountCur = line.CommissAmountCur,
                    CommissAmountMst = line.CommissAmountMst,
                    OlapCostValue = line.OlapCostValue,
                    TaxAmount = line.TaxAmount,
                    TaxAmountMst = line.TaxAmountMst,
                    InvoiceDate = line.InvoiceDate,
                    DlvDate = line.DlvDate,
                    PartDelivery = line.PartDelivery == NoYes.Yes,
                    CommissCalc = line.CommissCalc == NoYes.Yes,
                    TaxAutoGenerated = line.TaxAutoGenerated == NoYes.Yes,
                    OverrideSalesTax = line.OverrideSalesTax == NoYes.Yes,
                    MainAccountValue = ledger == null ? null : ledger.MainAccountValue,
                    BusinessUnitValue = dimension == null ? null : dimension.BusinessUnitValue,
                    CostCenterValue = dimension == null ? null : dimension.CostCenterValue,
                    DepartmentValue = dimension == null ? null : dimension.DepartmentValue,
                    DivisionValue = dimension == null ? null : dimension.DivisionValue,
                    ProjectValue = dimension == null ? null : dimension.ProjectValue,
                    ServiceLineValue = dimension == null ? null : dimension.ServiceLineValue,
            }).ToListAsync(ct);
        return new(200, new { AccountNum = account, CustomerName = customerName ?? string.Empty, Lines = lines }, string.Empty);
    }

    public async Task<SalesInvoiceResult> ListJournalAsync(CancellationToken ct)
    {
        var area = _company.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return new(400, null, "A company must be selected.");
        return new(200, await JournalRowsAsync(area, null, ct), string.Empty);
    }

    /// <summary>
    /// D365 Open customer invoices (CustOpenInvoicesListPage): open CustTransOpen rows of posted
    /// invoices, with their invoice journal for the Totals pane. Credit notes only when asked.
    /// </summary>
    public async Task<SalesInvoiceResult> ListOpenAsync(bool includeCreditNotes, CancellationToken ct)
    {
        var area = _company.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return new(400, null, "A company must be selected.");
        var open = await (from openTrans in Db.Set<CustTransOpen>().AsNoTracking()
                          join trans in Db.Set<CustTrans>().AsNoTracking() on openTrans.RefRecId equals trans.RecId
                          where openTrans.DataAreaId == area && trans.DataAreaId == area && trans.Invoice != ""
                              && (includeCreditNotes || trans.AmountCur > 0)
                          join customer in Db.Set<CustTable>().AsNoTracking().Where(x => x.DataAreaId == area)
                              on trans.AccountNum equals customer.AccountNum into customers
                          from customer in customers.DefaultIfEmpty()
                          join party in Db.Set<DirPartyTable>().AsNoTracking()
                              on customer.Party equals party.RecId into parties
                          from party in parties.DefaultIfEmpty()
                          join dim in Db.Set<DimensionAttributeValueSet>().AsNoTracking().Where(x => x.DataAreaId == area)
                              on trans.DefaultDimension equals dim.RecId into dimensions
                          from dimension in dimensions.DefaultIfEmpty()
                          orderby trans.AccountNum, trans.TransDate, openTrans.RecId
                          select new
                          {
                              OpenRecId = openTrans.RecId, TransRecId = trans.RecId, trans.Invoice, trans.Voucher,
                              trans.AccountNum, Name = party == null ? string.Empty : party.Name,
                              trans.TransDate, openTrans.DueDate, trans.CurrencyCode, InvoiceAmountCur = trans.AmountCur,
                              Payments = trans.SettleAmountCur, AmountNotSettled = openTrans.AmountCur,
                              Department = dimension == null ? string.Empty : dimension.DepartmentValue,
                              CostCenter = dimension == null ? string.Empty : dimension.CostCenterValue,
                              Worker = dimension == null ? string.Empty : dimension.WorkerValue
                          }).ToListAsync(ct);
        var workerIds = open.Select(x => x.Worker).Where(x => x.Length > 0).Distinct().ToList();
        var workerNames = await (from worker in Db.Set<IAX.IXApi.Modules.Finance.Foundation.HcmWorkers.HcmWorker>().AsNoTracking()
                                 join party in Db.Set<DirPartyTable>().AsNoTracking() on worker.Person equals party.RecId
                                 where workerIds.Contains(worker.PersonnelNumber)
                                 select new { worker.PersonnelNumber, party.Name }).ToListAsync(ct);
        var names = workerNames.GroupBy(x => x.PersonnelNumber).ToDictionary(x => x.Key, x => x.First().Name);
        var journals = (await JournalRowsAsync(area, open.Select(x => x.Invoice).Distinct().ToList(), ct))
            .GroupBy(x => (x.InvoiceId, x.LedgerVoucher)).ToDictionary(x => x.Key, x => x.First());
        var rows = open.Select(x => new CustOpenInvoiceRow(
            x.OpenRecId, x.TransRecId, x.Invoice, x.Voucher, x.AccountNum, x.Name, x.TransDate, x.DueDate,
            x.CurrencyCode, x.InvoiceAmountCur, x.Payments, x.AmountNotSettled, x.Department, x.CostCenter,
            x.Worker, names.GetValueOrDefault(x.Worker, string.Empty),
            journals.GetValueOrDefault((x.Invoice, x.Voucher)))).ToList();
        return new(200, rows, string.Empty);
    }

    /// <summary>Posted (non-proforma) invoice journals, newest first; optionally only the given invoices.</summary>
    private async Task<List<CustInvoiceJourListRow>> JournalRowsAsync(string area, IReadOnlyCollection<string>? invoiceIds,
        CancellationToken ct) =>
        await (from invoice in Db.Set<CustInvoiceJour>().AsNoTracking()
               where invoice.DataAreaId == area && invoice.Proforma == NoYes.No
                   && (invoiceIds == null || invoiceIds.Contains(invoice.InvoiceId))
               join order in Db.Set<SalesTable>().AsNoTracking().Where(x => x.DataAreaId == area)
                   on invoice.SalesId equals order.SalesId into orders
               from order in orders.DefaultIfEmpty()
               join worker in Db.Set<IAX.IXApi.Modules.Finance.Foundation.HcmWorkers.HcmWorker>().AsNoTracking()
                   on invoice.WorkerSalesTaker equals worker.RecId into workers
               from worker in workers.DefaultIfEmpty()
               join party in Db.Set<DirPartyTable>().AsNoTracking()
                   on worker.Person equals party.RecId into parties
               from party in parties.DefaultIfEmpty()
               orderby invoice.InvoiceDate descending, invoice.RecId descending
               select new CustInvoiceJourListRow
               {
                   RecId = invoice.RecId, InvoiceId = invoice.InvoiceId, InvoiceAccount = invoice.InvoiceAccount,
                   InvoicingName = invoice.InvoicingName, SalesId = invoice.SalesId,
                   WorkerId = worker == null ? string.Empty : worker.PersonnelNumber,
                   WorkerName = party == null ? string.Empty : party.Name,
                   ProjId = order == null ? string.Empty : order.ProjId,
                   InvoiceDate = invoice.InvoiceDate, LedgerVoucher = invoice.LedgerVoucher,
                   CurrencyCode = invoice.CurrencyCode, InvoiceAmount = invoice.InvoiceAmount,
                   SalesTaxAmount = invoice.SumTax, IntercompanyCompanyId = invoice.IntercompanyCompanyId,
                   IntercompanyPosted = invoice.IntercompanyPosted, EInvoiceLineSpecific = invoice.EInvoiceLineSpecific,
                   // Totals pane (D365 CustInvoiceJour totals, invoice and customer tabs).
                   ExchRate = invoice.ExchRate, SumLineDisc = invoice.SumLineDisc, SalesBalance = invoice.SalesBalance,
                   EndDisc = invoice.EndDisc, SumMarkup = invoice.SumMarkup, CashDisc = invoice.CashDisc,
                   CashDiscDate = invoice.CashDiscDate, DueDate = invoice.DueDate, Qty = invoice.Qty,
                   Volume = invoice.Volume, Weight = invoice.Weight, OrderAccount = invoice.OrderAccount,
                   CustGroup = invoice.CustGroup, OneTimeCustomer = invoice.OneTimeCustomer,
                   LanguageId = invoice.LanguageId, PostingProfile = invoice.PostingProfile
               }).ToListAsync(ct);

    public Task<SalesInvoiceResult> PostAsync(long salesRecId, SalesInvoicePostDto input, CancellationToken ct) =>
        Db.Database.CreateExecutionStrategy().ExecuteAsync(() => PostCoreAsync(salesRecId, input, ct));

    private async Task<SalesInvoiceResult> PostCoreAsync(long salesRecId, SalesInvoicePostDto input, CancellationToken ct)
    {
        var area = _company.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return new(400, null, "A company must be selected.");
        var date = (input.InvoiceDate ?? DateTime.UtcNow).Date;
        var support = new SubledgerPostingSupport(Db);
        await _unitOfWork.BeginTransactionAsync(ct);
        try
        {
            var order = await Db.Set<SalesTable>().FirstOrDefaultAsync(x => x.RecId == salesRecId && x.DataAreaId == area, ct);
            if (order == null) return await Fail(404, "Sales order was not found in the selected company.", ct);
            if (order.SalesType == SalesType.ReturnItem)
                return await Fail(422, "Return orders are credited through the return order credit note.", ct);
            await support.LockAsync($"SalesInvoice:{area}:{order.SalesId}", ct);

            if (!string.IsNullOrWhiteSpace(input.RequestId))
            {
                var previous = await Db.Set<CustInvoiceJour>().AsNoTracking().FirstOrDefaultAsync(x => x.DataAreaId == area
                    && x.SalesId == order.SalesId && x.ParmId == input.RequestId, ct);
                if (previous != null)
                {
                    await _unitOfWork.CommitTransactionAsync(ct);
                    return new(200, Summary(previous), "Sales invoice already posted for this request.");
                }
            }

            var invoiceAccount = string.IsNullOrWhiteSpace(order.InvoiceAccount) ? order.CustAccount : order.InvoiceAccount;
            var customer = await Db.Set<CustTable>().AsNoTracking()
                .FirstOrDefaultAsync(x => x.DataAreaId == area && x.AccountNum == invoiceAccount, ct);
            if (customer == null) return await Fail(422, "The invoice customer was not found.", ct);
            if (customer.Blocked is CustVendorBlocked.All or CustVendorBlocked.Invoicing)
                return await Fail(422, "The invoice customer is blocked for invoicing.", ct);
            // D365 credit limit (Credit limit management module).
            var credit = await new CreditLimitManagement.CreditLimitCheck(Db).CheckAsync(area,
                [order.CustAccount, invoiceAccount], CreditLimitManagement.CreditCheckPoint.SalesPosting, date, ct);
            if (credit.Refused) return await Fail(422, credit.Message!, ct);

            var dueDate = date;
            if (!string.IsNullOrWhiteSpace(order.PaymTerm))
            {
                var term = await Db.Set<PaymTerm>().AsNoTracking().SingleOrDefaultAsync(
                    x => x.DataAreaId == area && x.PaymTermId == order.PaymTerm, ct);
                if (term == null) return await Fail(422, "The sales order payment terms were not found in this company.", ct);
                try { dueDate = await IAX.IXApi.Modules.Finance.Foundation.PaymentTerms.PaymentDueDateCalculator.CalculateAsync(Db, area, date, term, ct); }
                catch (InvalidOperationException ex) { return await Fail(422, ex.Message, ct); }
            }
            var lines = await Db.Set<SalesLine>().Where(x => x.DataAreaId == area && x.SalesId == order.SalesId).ToListAsync(ct);
            var selection = new List<(SalesLine Line, decimal Qty)>();
            if (input.Lines == null || input.Lines.Count == 0)
            {
                selection.AddRange(lines.Where(x => x.RemainSalesFinancial - (x.StockedProduct == NoYes.Yes ? x.RemainSalesPhysical : 0m) > 0)
                    .Select(x => (x, x.RemainSalesFinancial - (x.StockedProduct == NoYes.Yes ? x.RemainSalesPhysical : 0m))));
            }
            else
            {
                var selectedLineIds = new HashSet<long>();
                foreach (var request in input.Lines)
                {
                    if (!selectedLineIds.Add(request.SalesLineRecId))
                        return await Fail(422, $"Sales line {request.SalesLineRecId} appears more than once in this invoice request.", ct);
                    var line = lines.FirstOrDefault(x => x.RecId == request.SalesLineRecId);
                    if (line == null) return await Fail(404, $"Sales line {request.SalesLineRecId} was not found on this order.", ct);
                    if (request.Qty <= 0) return await Fail(422, "The invoice quantity must be greater than zero.", ct);
                    var deliveredNotInvoiced = line.RemainSalesFinancial - (line.StockedProduct == NoYes.Yes ? line.RemainSalesPhysical : 0m);
                    if (request.Qty > line.RemainSalesFinancial)
                        return await Fail(422, $"Invoice quantity for item {line.ItemId} exceeds the uninvoiced quantity {line.RemainSalesFinancial}.", ct);
                    // D365 "Deduction requirements": when Yes, only delivered quantity can be invoiced.
                    // When No, the invoice delivers the rest itself (no packing slip).
                    if (request.Qty > deliveredNotInvoiced
                        && (await support.ResolveItemModelPolicyAsync(area, line.ItemId, ct))?.MandatoryDeduct != NoYes.No)
                        return await Fail(422, $"Invoice quantity for item {line.ItemId} exceeds the delivered, uninvoiced quantity {deliveredNotInvoiced}.", ct);
                    selection.Add((line, request.Qty));
                }
            }
            if (selection.Count == 0) return await Fail(422, "There is no delivered, uninvoiced quantity to invoice.", ct);

            var ledger = await support.LoadLedgerContextAsync(area, date,
                LedgerPostingModule.Customer, _currentUser.GetCurrentUserId(), ct);
            if (string.IsNullOrWhiteSpace(order.CurrencyCode))
                return await Fail(422, "The sales order has no currency.", ct);
            // The order amounts are translated into the ledger accounting and reporting currencies
            // at the invoice date rate, resolved once so every line of the voucher uses the same
            // rate. Inventory cost is already an accounting-currency amount, so the cost of goods
            // lines below are posted in that currency and are not translated.
            var translation = await SubledgerCurrencyTranslation.LoadAsync(Db, area, ledger.Ledger,
                order.CurrencyCode, date, ct);
            var customerAccount = await support.ResolveCustomerSummaryAsync(area, order.PostingProfile, customer, ct);
            if (order.DiscPercent is < 0m or > 100m)
                return await Fail(422, "The total discount percentage must be between 0 and 100.", ct);
            var endDiscountItems = new HashSet<string>();
            if (order.DiscPercent != 0m)
            {
                var itemIds = selection.Select(x => x.Line.ItemId).Distinct().ToList();
                var modules = await Db.Set<InventTableModule>().AsNoTracking().Where(x => x.DataAreaId == area
                    && x.ModuleType == ModuleInventPurchSales.Sales && itemIds.Contains(x.ItemId)).ToListAsync(ct);
                if (itemIds.Any(item => !modules.Any(x => x.ItemId == item)))
                    return await Fail(422, "Sales item setup is required to determine total-discount eligibility.", ct);
                endDiscountItems = modules.Where(x => x.EndDisc == NoYes.Yes).Select(x => x.ItemId).ToHashSet();
            }
            var invoiceId = (await _numbers.NextAsync("CustInvoiceJour", area, ct)).Code;
            var entry = support.NewEntry(area, invoiceId, invoiceId, date, ledger);
            Db.Add(entry);
            await _unitOfWork.CompleteAsync(ct);
            var currency = ledger.Ledger.AccountingCurrency;

            decimal totalRevenue = 0, totalTax = 0, totalQty = 0;
            decimal totalLineDiscount = 0, totalEndDiscount = 0;
            // D365 TaxParameters.TaxLessCashDisc: sales tax is calculated on the amount less the
            // order's cash discount percentage (the receivable stays gross).
            var taxBaseFactor = 1m;
            if ((await Tax.TaxParametersService.PeekAsync(Db, area, ct))?.TaxLessCashDisc == NoYes.Yes
                && !string.IsNullOrWhiteSpace(order.CashDisc))
            {
                var cashDiscPct = await Db.Set<CashDisc>().AsNoTracking()
                    .Where(x => x.DataAreaId == area && x.CashDiscCode == order.CashDisc)
                    .Select(x => x.DiscPct).FirstOrDefaultAsync(ct);
                if (cashDiscPct != 0m && order.InclTax)
                    return await Fail(422, "Sales tax after cash discount is not calculated for amounts that include sales tax.", ct);
                taxBaseFactor = 1m - cashDiscPct / 100m;
            }
            var taxByCode = new Dictionary<string, (decimal Base, decimal Tax, decimal Rate, string Group, string ItemGroup)>();
            foreach (var (line, qty) in selection)
            {
                var boundaryError = await IAX.IXApi.Modules.Finance.Inventory.InventoryFinancialBoundary.CheckAsync(Db, area, line.ItemId, date, ct);
                if (boundaryError != null) return await Fail(422, boundaryError, ct);
                var inventQty = qty == line.RemainSalesFinancial
                    ? line.RemainInventFinancial
                    : decimal.Round(qty * line.QtyOrdered / (line.SalesQty == 0 ? 1 : line.SalesQty), 6);
                var ratio = line.SalesQty == 0 ? 0m : qty / line.SalesQty;
                var lineDiscount = decimal.Round(line.LineDisc * ratio, 2, MidpointRounding.AwayFromZero);
                var multiLineDiscount = decimal.Round(line.MultiLnDisc * ratio, 2, MidpointRounding.AwayFromZero);
                var beforeEndDiscount = decimal.Round((line.LineAmount - line.LineDisc - line.MultiLnDisc) * ratio, 2, MidpointRounding.AwayFromZero);
                var endDiscount = endDiscountItems.Contains(line.ItemId)
                    ? decimal.Round(beforeEndDiscount * order.DiscPercent / 100m, 2, MidpointRounding.AwayFromZero) : 0m;
                var net = beforeEndDiscount - endDiscount;
                totalLineDiscount += lineDiscount + multiLineDiscount;
                totalEndDiscount += endDiscount;

                await support.RequireTaxGroupAsync(area, true, line.TaxGroup, $"Sales line {line.LineNum:0.##} ({line.ItemId})", ct);
                var codes = await support.ApplicableTaxCodesAsync(area, line.TaxGroup, line.TaxItemGroup, date, ct);
                var rate = codes.Sum(x => x.Rate);
                var lineTax = order.InclTax && rate > 0
                    ? decimal.Round(net * rate / (100m + rate), 2, MidpointRounding.AwayFromZero)
                    : decimal.Round(net * taxBaseFactor * rate / 100m, 2, MidpointRounding.AwayFromZero);
                var revenue = order.InclTax ? net - lineTax : net;
                foreach (var (code, codeTax) in SubledgerPostingSupport.AllocateTax(codes, lineTax))
                {
                    var current = taxByCode.GetValueOrDefault(code);
                    taxByCode[code] = (current.Base + decimal.Round(revenue * taxBaseFactor, 2, MidpointRounding.AwayFromZero), current.Tax + codeTax,
                        codes.Single(x => x.Code == code).Rate, line.TaxGroup, line.TaxItemGroup);
                }

                var (cogs, physicalReversals, inventOrigin) = await IssueInventoryAsync(area, order, line, inventQty, invoiceId, date, ct);
                var customerScope = await support.CustomerScopeAsync(area,
                    order.InvoiceAccount.Length > 0 ? order.InvoiceAccount : order.CustAccount, ct);
                var revenueAccount = await support.ResolveInventPostingAsync(area, line.ItemId, InventAccountType.SalesRevenue, ct,
                    custVendAccount: customerScope.Account, custVendGroup: customerScope.Group, taxGroupId: line.TaxGroup);
                Db.Add(translation.AccountEntry(area, entry.RecId, revenueAccount, LedgerPostingType.SalesRevenue, -revenue,
                    $"Sales {order.SalesId} item {line.ItemId}", -inventQty));
                // D365 "Post financial inventory" = No: the invoice posts revenue only; the issue
                // cost stays in the inventory subledger.
                if (cogs != 0m && await support.PostsFinancialInventoryAsync(area, line.ItemId, ct))
                {
                    var consumption = await support.ResolveInventPostingAsync(area, line.ItemId, InventAccountType.SalesConsump, ct,
                        custVendAccount: customerScope.Account, custVendGroup: customerScope.Group, taxGroupId: line.TaxGroup);
                    var issueAccount = await support.ResolveInventPostingAsync(area, line.ItemId, InventAccountType.SalesIssue, ct,
                        custVendAccount: customerScope.Account, custVendGroup: customerScope.Group, taxGroupId: line.TaxGroup);
                    Db.AddRange(
                        SubledgerPostingSupport.AccountEntry(area, entry.RecId, consumption, LedgerPostingType.SalesConsump, cogs,
                            $"Cost of {line.ItemId} invoiced on {invoiceId}", inventQty, currency),
                        SubledgerPostingSupport.AccountEntry(area, entry.RecId, issueAccount, LedgerPostingType.SalesIssue, -cogs,
                            $"Inventory issue {line.ItemId} invoiced on {invoiceId}", -inventQty, currency));
                    Db.Add(IAX.IXApi.Modules.Finance.Inventory.InventTransPosting.InventTransPostingService.Record(
                        area, inventOrigin, line.ItemId, InventTransPostingType.Financial, date, invoiceId,
                        issueAccount, LedgerPostingType.SalesIssue, consumption, LedgerPostingType.SalesConsump));
                }
                // The financial update takes over from the delivery, so its physical posting is reversed.
                foreach (var reversal in physicalReversals)
                    await new PackingSlip.PackingSlipPhysicalPosting(Db)
                        .ReverseAsync(area, inventOrigin, entry.RecId, date, currency, reversal.Cost, ct,
                            reversal.PackingSlipId, reversal.FullyInvoiced);

                Db.Set<CustInvoiceTrans>().Add(new CustInvoiceTrans
                {
                    DataAreaId = area, InvoiceId = invoiceId, InvoiceDate = date, SalesId = order.SalesId,
                    LineNum = line.LineNum, ItemId = line.ItemId, InventDimId = line.InventDimId,
                    InventTransId = line.InventTransId, Qty = qty, QtyPhysical = qty, InventQty = inventQty,
                    SalesPrice = line.SalesPrice, PriceUnit = line.PriceUnit, SalesUnit = line.SalesUnit,
                    LineAmount = revenue, LineAmountMst = translation.ToAccounting(revenue), TaxAmount = lineTax,
                    LineDisc = lineDiscount, LinePercent = line.LinePercent, MultiLnDisc = multiLineDiscount, MultiLnPercent = line.MultiLnPercent,
                    SumLineDisc = lineDiscount + multiLineDiscount, SumLineDiscMst = translation.ToAccounting(lineDiscount + multiLineDiscount),
                    TaxGroup = line.TaxGroup, TaxItemGroup = line.TaxItemGroup, CurrencyCode = order.CurrencyCode
                });

                var directSalesQty = line.StockedProduct == NoYes.Yes
                    ? Math.Max(0m, qty - (line.RemainSalesFinancial - line.RemainSalesPhysical)) : 0m;
                line.RemainSalesFinancial -= qty;
                if (line.StockedProduct != NoYes.Yes) line.RemainSalesPhysical = line.RemainSalesFinancial;
                else if (directSalesQty > 0)
                {
                    line.RemainSalesPhysical -= directSalesQty;
                    line.RemainInventPhysical = Math.Max(0m, line.RemainInventPhysical - (directSalesQty == qty ? inventQty
                        : decimal.Round(inventQty * directSalesQty / qty, 6)));
                }
                line.RemainInventFinancial = Math.Max(0m, line.RemainInventFinancial - inventQty);
                if (line.RemainSalesFinancial <= 0 && line.RemainSalesPhysical <= 0) line.SalesStatus = SalesStatus.Invoiced;
                totalRevenue += revenue;
                totalTax += lineTax;
                totalQty += qty;
            }

            // Order and line charges post here, before tax, so a charge billed to the customer is
            // part of the invoice total and its tax joins the rest of the voucher's tax.
            var charges = await new SalesChargePosting(Db).PostAsync(area, order, entry.RecId, invoiceId,
                date, translation, support, customerAccount, ct);
            foreach (var (code, chargeBase, chargeTax, chargeRate, group, itemGroup) in charges.TaxByCode)
            {
                var current = taxByCode.GetValueOrDefault(code);
                taxByCode[code] = (current.Base + chargeBase, current.Tax + chargeTax,
                    current.Rate != 0m ? current.Rate : chargeRate,
                    current.Group.Length > 0 ? current.Group : group,
                    current.ItemGroup.Length > 0 ? current.ItemGroup : itemGroup);
            }
            totalTax += charges.Tax;

            foreach (var (code, value) in taxByCode)
            {
                // A zero-rated code has no amount to post, so it resolves no payable account and
                // adds no ledger line - but its base is still recorded below, so the turnover can
                // be reported under the code.
                if (value.Tax != 0m)
                {
                    var payable = await support.ResolveTaxPayableAsync(area, code, ct);
                    Db.Add(translation.AccountEntry(area, entry.RecId, payable, LedgerPostingType.Tax, -value.Tax,
                        $"Sales tax {code} on {invoiceId}", 0m));
                }
                Db.Set<TaxTrans>().Add(TaxTransaction(area, date, invoiceId, code, value.Group, value.ItemGroup,
                    order.CurrencyCode, currency, -value.Base, -value.Tax,
                    translation.ToAccounting(-value.Base), translation.ToAccounting(-value.Tax),
                    translation.ToReporting(-value.Base), translation.ToReporting(-value.Tax), value.Rate,
                    await support.TaxDirectionAsync(area, value.Group, code, sales: true, ct)));
            }

            // Charges debited to the customer are part of what the customer owes; charges the
            // company absorbs posted to their own accounts above and are not in the total.
            var total = totalRevenue + charges.BilledToCustomer + totalTax;
            // The customer line balances the voucher exactly against the lines already translated,
            // rather than translating the total again, which could disagree by a rounding unit.
            var customerEntry = translation.BalancingEntry(area, entry.RecId, customerAccount,
                LedgerPostingType.CustBalance, total, $"Customer invoice {invoiceId}", 0m);
            Db.Add(customerEntry);
            // The customer's accounting-currency debt is the same figure the ledger received, so
            // the subledger and the ledger cannot drift apart.
            var totalAccounting = customerEntry.AccountingCurrencyAmount;
            var totalReporting = customerEntry.ReportingCurrencyAmount;
            Db.Add(new SubledgerVoucherGeneralJournalEntry
            {
                DataAreaId = area, GeneralJournalEntry = entry.RecId, Voucher = invoiceId, VoucherDataAreaId = area, AccountingDate = date
            });
            await AddCustomerTransactionAsync(area, order, invoiceAccount, invoiceId, date, dueDate, total, LedgerTransType.Sales,
                $"Sales order {order.SalesId}", totalAccounting, totalReporting, ct, totalTax);

            var journal = new CustInvoiceJour
            {
                DataAreaId = area, InvoiceId = invoiceId, InvoiceDate = date, SalesId = order.SalesId,
                OrderAccount = order.CustAccount, InvoiceAccount = invoiceAccount, CustGroup = order.CustGroup,
                CurrencyCode = order.CurrencyCode, LedgerVoucher = invoiceId, ParmId = input.RequestId ?? string.Empty,
                Qty = totalQty, SalesBalance = totalRevenue, SumTax = totalTax, InvoiceAmount = total,
                SalesBalanceMst = translation.ToAccounting(totalRevenue), SumTaxMst = translation.ToAccounting(totalTax),
                InvoiceAmountMst = totalAccounting,
                SumLineDisc = totalLineDiscount, SumLineDiscMst = translation.ToAccounting(totalLineDiscount),
                EndDisc = totalEndDiscount, EndDiscMst = translation.ToAccounting(totalEndDiscount),
                SumMarkup = charges.BilledToCustomer, SumMarkupMst = translation.ToAccounting(charges.BilledToCustomer),
                Payment = order.PaymTerm, PostingProfile = order.PostingProfile, DueDate = dueDate
            };
            Db.Set<CustInvoiceJour>().Add(journal);

            if (lines.All(x => x.SalesStatus == SalesStatus.Invoiced || x.SalesStatus == SalesStatus.Canceled))
                order.SalesStatus = SalesStatus.Invoiced;
            order.DocumentStatus = DocumentStatus.Invoice;
            await _unitOfWork.CompleteAsync(ct);
            await _unitOfWork.CommitTransactionAsync(ct);
            return new(200, Summary(journal), "Sales invoice posted.");
        }
        catch (SubledgerPostingException ex)
        {
            return await Fail(422, ex.Message, ct);
        }
        catch
        {
            await _unitOfWork.RollbackTransactionAsync(ct);
            Db.ChangeTracker.Clear();
            throw;
        }
    }

    // Financial issue: Deducted -> Sold for the invoiced inventory quantity at provisional running-average cost.
    private async Task<(decimal Cogs, List<(string PackingSlipId, decimal Cost, bool FullyInvoiced)> PhysicalReversals, long InventTransOrigin)> IssueInventoryAsync(
        string area, SalesTable order, SalesLine line, decimal inventQty, string invoiceId, DateTime date, CancellationToken ct)
    {
        if (line.StockedProduct != NoYes.Yes)
        {
            var policy = await new SubledgerPostingSupport(Db).ResolveItemModelPolicyAsync(area, line.ItemId, ct);
            if (policy == null)
            {
                // A Service item with no model group assignment is non-stocked. That is the same
                // rule `SalesInventoryDemandService` applies when it declines to raise inventory
                // demand for the line, so invoicing has to agree with it: demanding a model group
                // here made such a line impossible to invoice, because a non-stocked model group
                // cannot be created in the first place. Any other item with no group is still
                // refused, so a genuinely unconfigured stocked item cannot slip through.
                var itemType = await Db.Set<InventTable>().AsNoTracking()
                    .Where(x => x.DataAreaId == area && x.ItemId == line.ItemId)
                    .Select(x => (ItemType?)x.ItemType).FirstOrDefaultAsync(ct);
                if (itemType != ItemType.Service)
                    throw new SubledgerPostingException($"Item model group is missing for {line.ItemId}.");
                return (0m, [], 0L);
            }
            if (policy.StockedProduct == NoYes.Yes)
                throw new SubledgerPostingException($"Stocked product policy conflicts with sales line {line.RecId}.");
            return (0m, [], 0L);
        }
        var origin = await Db.Set<InventTransOrigin>().FirstOrDefaultAsync(x => x.DataAreaId == area
            && x.InventTransId == line.InventTransId && x.ReferenceId == order.SalesId
            && x.ReferenceCategory == InventRefType.SalesTable, ct)
            ?? throw new SubledgerPostingException($"Inventory origin is missing for item {line.ItemId}.");
        var deducted = (await Db.Set<InventTrans>().Where(x => x.DataAreaId == area && x.InventTransOrigin == origin.RecId
            && x.StatusIssue == StatusIssue.Deducted).ToListAsync(ct)).OrderBy(x => x.RecId).ToList();
        var modelPolicy = await new SubledgerPostingSupport(Db).ResolveItemModelPolicyAsync(area, line.ItemId, ct);
        var deliveredQty = Math.Min(inventQty, deducted.Sum(x => -x.Qty));
        var directQty = inventQty - deliveredQty;
        if (directQty > 0 && modelPolicy?.MandatoryDeduct != NoYes.No)
            throw new SubledgerPostingException($"Delivered inventory does not cover the invoice for item {line.ItemId}.");

        var site = await Db.Set<InventDim>().AsNoTracking().Where(x => x.DataAreaId == area && x.InventDimId == line.InventDimId)
            .Select(x => x.InventSiteId).FirstOrDefaultAsync(ct) ?? string.Empty;
        // D365 "Financial negative inventory" = No: a sale is invoiced only against stock whose
        // purchase is already financially updated (InventSum.PostedQty at the site).
        var financialPolicy = await new SubledgerPostingSupport(Db).ResolveItemModelPolicyAsync(area, line.ItemId, ct);
        if (financialPolicy?.NegativeFinancial != NoYes.Yes)
        {
            // Tracked rows, so an earlier line of this same invoice is already counted.
            var financialOnHand = (await Db.Set<InventSum>()
                .Where(x => x.DataAreaId == area && x.ItemId == line.ItemId && x.InventSiteId == site)
                .ToListAsync(ct)).Sum(x => x.PostedQty);
            if (financialOnHand < inventQty)
                throw new SubledgerPostingException(
                    $"Financial inventory for item {line.ItemId} is {financialOnHand}; the item model group does not allow financial negative inventory.");
        }
        var unitCost =await IAX.IXApi.Modules.Finance.Inventory.InventoryMovement.SiteRunningAverageCostAsync(Db, area, line.ItemId, site, ct);
        // The cost of goods sold is rounded once, on the whole invoiced quantity, because that single
        // amount is what the ledger entry and InventSum.PostedValue carry. The per-transaction
        // CostAmountPosted rows below are then allocated out of it cumulatively, so the last row
        // carries the rounding remainder and the rows always sum back to the posted amount.
        var cogs = decimal.Round(inventQty * unitCost, 2, MidpointRounding.AwayFromZero);
        var left = deliveredQty;
        var physicalReleased = 0m;
        var allocatedQty = 0m;
        var allocatedCost = 0m;
        var remainingBySlip = deducted.GroupBy(x => x.PackingSlipId).ToDictionary(x => x.Key, x => x.Sum(y => -y.Qty));
        var releasedBySlip = new Dictionary<string, decimal>();
        foreach (var source in deducted)
        {
            if (left <= 0) break;
            var available = -source.Qty;
            var take = Math.Min(available, left);
            var released = take == available ? -source.CostAmountPhysical
                : decimal.Round(-source.CostAmountPhysical * take / available, 4, MidpointRounding.AwayFromZero);
            if (take < available)
                Db.Set<InventTrans>().Add(new InventTrans
                {
                    DataAreaId = source.DataAreaId, InventTransOrigin = source.InventTransOrigin, ItemId = source.ItemId,
                    InventDimId = source.InventDimId, Qty = -(available - take), StatusIssue = StatusIssue.Deducted,
                    StatusReceipt = StatusReceipt.None, ValueOpen = InventTransOpen.Yes, CurrencyCode = source.CurrencyCode,
                    DateExpected = source.DateExpected, DatePhysical = source.DatePhysical, DateStatus = source.DateStatus,
                    DateInvent = source.DateInvent, PackingSlipId = source.PackingSlipId, VoucherPhysical = source.VoucherPhysical,
                    CostAmountPhysical = source.CostAmountPhysical + released
                });
            source.Qty = -take;
            source.StatusIssue = StatusIssue.Sold;
            source.DateFinancial = date;
            source.DateStatus = date;
            source.InvoiceId = invoiceId;
            source.Voucher = invoiceId;
            allocatedQty += take;
            var cumulativeCost = allocatedQty == inventQty ? cogs
                : decimal.Round(cogs * allocatedQty / inventQty, 2, MidpointRounding.AwayFromZero);
            source.CostAmountPosted = -(cumulativeCost - allocatedCost);
            allocatedCost = cumulativeCost;
            physicalReleased += released;
            releasedBySlip[source.PackingSlipId] = releasedBySlip.GetValueOrDefault(source.PackingSlipId) + released;
            remainingBySlip[source.PackingSlipId] -= take;
            source.CostAmountPhysical = 0m;
            left -= take;
        }
        var summary = await Db.Set<InventSum>().SingleOrDefaultAsync(x => x.DataAreaId == area
            && x.ItemId == line.ItemId && x.InventDimId == line.InventDimId, ct)
            ?? throw new SubledgerPostingException($"Inventory summary is missing for item {line.ItemId}.");
        if (directQty > 0)
        {
            // Deduction requirements = No: the invoice delivers the rest from the line's own open
            // demand (picked, then reserved, then ordered), as a packing slip would, and goes
            // straight to Sold. Availability and picking rules apply as on the packing slip.
            var demand = (await Db.Set<InventTrans>().Where(x => x.DataAreaId == area && x.InventTransOrigin == origin.RecId
                && (x.StatusIssue == StatusIssue.Picked || x.StatusIssue == StatusIssue.ReservPhysical
                    || x.StatusIssue == StatusIssue.Ordered)).ToListAsync(ct))
                .OrderBy(x => x.StatusIssue == StatusIssue.Picked ? 0 : x.StatusIssue == StatusIssue.ReservPhysical ? 1 : 2)
                .ThenBy(x => x.RecId).ToList();
            if (demand.Sum(x => -x.Qty) < directQty)
                throw new SubledgerPostingException($"Open demand does not cover the invoice for item {line.ItemId}.");
            var ownPicked = demand.Where(x => x.StatusIssue == StatusIssue.Picked).Sum(x => -x.Qty);
            var ownReserved = demand.Where(x => x.StatusIssue == StatusIssue.ReservPhysical).Sum(x => -x.Qty);
            if (modelPolicy?.MandatoryPick == NoYes.Yes && ownPicked < directQty)
                throw new SubledgerPostingException($"Item {line.ItemId} requires picking before it is delivered.");
            if (modelPolicy?.NegativePhysical != NoYes.Yes
                && summary.PhysicalInvent - summary.ReservPhysical - summary.Picked + ownReserved + ownPicked < directQty)
                throw new SubledgerPostingException($"Available physical stock excluding other reservations is insufficient for item {line.ItemId}.");
            var directLeft = directQty;
            foreach (var source in demand)
            {
                if (directLeft <= 0) break;
                var open = -source.Qty;
                var take = Math.Min(open, directLeft);
                var priorStatus = source.StatusIssue;
                if (take < open)
                    Db.Set<InventTrans>().Add(new InventTrans
                    {
                        DataAreaId = source.DataAreaId, InventTransOrigin = source.InventTransOrigin, ItemId = source.ItemId,
                        InventDimId = source.InventDimId, InventDimFixed = source.InventDimFixed, Qty = -(open - take),
                        StatusIssue = priorStatus, StatusReceipt = StatusReceipt.None, ValueOpen = InventTransOpen.Yes,
                        CurrencyCode = source.CurrencyCode, DateExpected = source.DateExpected, DateStatus = source.DateStatus
                    });
                source.Qty = -take;
                source.StatusIssue = StatusIssue.Sold;
                source.DatePhysical = date;
                source.DateInvent = date;
                source.DateFinancial = date;
                source.DateStatus = date;
                source.InvoiceId = invoiceId;
                source.Voucher = invoiceId;
                allocatedQty += take;
                var cumulativeCost = allocatedQty == inventQty ? cogs
                    : decimal.Round(cogs * allocatedQty / inventQty, 2, MidpointRounding.AwayFromZero);
                source.CostAmountPosted = -(cumulativeCost - allocatedCost);
                allocatedCost = cumulativeCost;
                if (priorStatus == StatusIssue.Ordered) summary.OnOrder -= take;
                else if (priorStatus == StatusIssue.ReservPhysical) summary.ReservPhysical -= take;
                else summary.Picked -= take;
                directLeft -= take;
            }
            summary.PhysicalInvent -= directQty;
            summary.AvailPhysical = summary.PhysicalInvent - summary.ReservPhysical - summary.Picked;
        }
        summary.Deducted -= deliveredQty;   // no longer delivered-not-invoiced
        summary.PostedQty -= inventQty;  // financially issued (physical already reduced at packing slip)
        summary.PostedValue -= cogs;
        summary.PhysicalValue += physicalReleased; // the delivery's provisional value is handed over
        summary.LastUpdDatePhysical = date;
        return (cogs, releasedBySlip.Select(x => (x.Key, x.Value, remainingBySlip[x.Key] == 0m)).ToList(), origin.RecId);
    }


    private async Task AddCustomerTransactionAsync(string area, SalesTable order, string invoiceAccount, string invoiceId,
        DateTime date, DateTime dueDate, decimal amount, LedgerTransType type, string text,
        decimal accountingAmount, decimal reportingAmount, CancellationToken ct, decimal taxAmount = 0m)
    {
        // AmountCur is what the customer owes in the order currency; AmountMst and the reporting
        // amount are the same debt as the ledger recorded it, passed in so the two cannot differ.
        var custTrans = new CustTrans
        {
            DataAreaId = area, AccountNum = invoiceAccount, OrderAccount = order.CustAccount, TransDate = date,
            Voucher = invoiceId, Invoice = invoiceId, DocumentNum = invoiceId, DocumentDate = date, Txt = text,
            TransType = type, CurrencyCode = order.CurrencyCode, AmountCur = amount, AmountMst = accountingAmount,
            ReportingCurrencyAmount = reportingAmount, DueDate = dueDate, PaymTermId = order.PaymTerm, PaymMode = order.PaymMode,
            PostingProfile = order.PostingProfile, DefaultDimension = order.DefaultDimension,
            // The order's cash discount code travels to the transaction, which is where settlement
            // reads it from. The base date is the invoice date unless the order set its own.
            CashDiscCode = order.CashDisc,
            CashDiscBaseDate = order.CashDiscBaseDate == default ? date : order.CashDiscBaseDate
        };
        Db.Set<CustTrans>().Add(custTrans);
        await _unitOfWork.CompleteAsync(ct);

        // The open row carries the discount it could earn, so it can be read without re-deriving
        // it. Settlement resolves the discount itself through the same resolver, so this is
        // reporting detail rather than the figure settlement depends on.
        // Terms with a payment schedule give one open row per installment, each with its own due date (D365).
        var installments = await Foundation.PaymentTerms.PaymentScheduleOpenRows.SplitAsync(Db, area, custTrans.PaymTermId,
            dueDate, amount, accountingAmount, reportingAmount, ct, taxAmount);
        foreach (var installment in installments)
        {
            var terms = await Foundation.CashDiscount.CashDiscountResolver.ResolveAsync(Db, area,
                custTrans.CashDiscCode, custTrans.CashDiscBaseDate, installment.AmountCur, ct);
            Db.Set<CustTransOpen>().Add(new CustTransOpen
            {
                DataAreaId = area, AccountNum = invoiceAccount, RefRecId = custTrans.RecId, TransDate = date,
                DueDate = installment.DueDate, AmountCur = installment.AmountCur, AmountMst = installment.AmountMst,
                ReportingCurrencyAmount = installment.ReportingAmount,
                CashDiscDate = terms.Applies ? terms.DiscountDate : default,
                PossibleCashDisc = terms.PossibleAmount,
                CashDiscountLedgerDimension = terms.Discount?.CashDiscLedgerDimension ?? 0
            });
        }
    }

    /// <summary>
    /// The posted tax row. The Cur amounts are in the document currency; the unsuffixed and Rep
    /// amounts are the accounting and reporting translations, which is what tax settlement sums.
    /// They default to the document amounts so a same-currency caller is unchanged.
    /// </summary>
    internal static TaxTrans TaxTransaction(string area, DateTime date, string voucher, string code, string group,
        string itemGroup, string sourceCurrency, string currency, decimal baseAmount, decimal taxAmount,
        decimal? accountingBase = null, decimal? accountingTax = null,
        decimal? reportingBase = null, decimal? reportingTax = null, decimal rate = 0m,
        TaxDirection direction = TaxDirection.Outgoing) => new()
    {
        DataAreaId = area, TransDate = date, Voucher = voucher, TaxCode = code, TaxGroup = group, TaxItemGroup = itemGroup,
        // The rate applied, so a posted document stays explainable after the rate changes, and so a
        // zero-rated row is distinguishable from one whose rate was never recorded.
        TaxValue = rate,
        TaxDirection = direction, SourceCurrencyCode = sourceCurrency, CurrencyCode = currency,
        SourceBaseAmountCur = baseAmount, SourceTaxAmountCur = taxAmount, TaxBaseAmountCur = baseAmount, TaxAmountCur = taxAmount,
        TaxBaseAmount = accountingBase ?? baseAmount, TaxAmount = accountingTax ?? taxAmount,
        TaxBaseAmountRep = reportingBase ?? baseAmount, TaxAmountRep = reportingTax ?? taxAmount
    };

    private static object Summary(CustInvoiceJour journal) => new
    {
        invoiceId = journal.InvoiceId, salesId = journal.SalesId, invoiceDate = journal.InvoiceDate,
        qty = journal.Qty, salesBalance = journal.SalesBalance, sumTax = journal.SumTax, invoiceAmount = journal.InvoiceAmount
    };

    private async Task<SalesInvoiceResult> Fail(int status, string message, CancellationToken ct)
    {
        await _unitOfWork.RollbackTransactionAsync(ct);
        Db.ChangeTracker.Clear();
        return new(status, null, message);
    }
}
