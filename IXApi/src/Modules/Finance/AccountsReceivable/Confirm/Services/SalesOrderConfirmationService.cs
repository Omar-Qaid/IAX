using System.Data;
using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Administration.NumberSequences;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.AccountsReceivable.Invoice;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Foundation.Currency;
using IAX.IXApi.Shared.Application.Identity;
using FluentValidation;
using Mapster;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable.Confirm;

public sealed class SalesOrderConfirmationService : BaseService<CustConfirmJour>, ISalesOrderConfirmationService
{
    private readonly ISysNumberSequenceService _numberSequences;
    private readonly ICompanyExecutionContext _company;
    private readonly IValidator<PostConfirmationRequest> _validator;

    private DbContext db => _unitOfWork.Context;

    public SalesOrderConfirmationService(
        IUnitOfWork unitOfWork,
        ICurrentUserService currentUser,
        ISysNumberSequenceService numberSequences,
        ICompanyExecutionContext company,
        IValidator<PostConfirmationRequest> validator)
        : base(unitOfWork, currentUser)
    {
        _numberSequences = numberSequences;
        _company = company;
        _validator = validator;
    }

    public SalesOrderConfirmationService(
        IUnitOfWork unitOfWork,
        ISysNumberSequenceService numberSequences,
        ICompanyExecutionContext company,
        IValidator<PostConfirmationRequest> validator)
        : this(unitOfWork, new NullCurrentUserService(company), numberSequences, company, validator)
    {
    }

    private sealed class NullCurrentUserService(ICompanyExecutionContext company) : ICurrentUserService
    {
        public string GetCurrentUserId() => string.Empty;
        public string GetOwnerAccountId() => string.Empty;
        public string GetDataAreaId() => company.GetDataAreaId();
    }

    public async Task<ConfirmationResult> ListAsync(long recId, CancellationToken ct)
    {
        var order = await FindOrderAsync(recId, ct);
        if (order == null) return new(404, null, "Sales order was not found in the selected company.");
        var rows = await db.Set<CustConfirmJour>().AsNoTracking()
            .Where(x => x.DataAreaId == order.DataAreaId && x.SalesId == order.SalesId)
            .OrderByDescending(x => x.ConfirmDate).ThenByDescending(x => x.RecId)
            .ToListAsync(ct);
        return new(200, rows.Adapt<List<ConfirmationListItemDto>>());
    }

    public async Task<ConfirmationResult> GetAsync(long recId, long confirmationRecId, CancellationToken ct)
    {
        var order = await FindOrderAsync(recId, ct);
        if (order == null) return new(404, null, "Sales order was not found in the selected company.");
        var journal = await db.Set<CustConfirmJour>().AsNoTracking().SingleOrDefaultAsync(
            x => x.RecId == confirmationRecId && x.DataAreaId == order.DataAreaId && x.SalesId == order.SalesId, ct);
        if (journal == null) return new(404, null, "Confirmation was not found.");
        var lines = await db.Set<CustConfirmTrans>().AsNoTracking()
            .Where(x => x.DataAreaId == journal.DataAreaId && x.ConfirmId == journal.ConfirmId
                && x.SalesId == journal.SalesId).ToListAsync(ct);
        var dimensionIds = lines.Select(x => x.InventDimId).Where(x => x != "").Distinct().ToList();
        var dimensions = await db.Set<InventDim>().AsNoTracking()
            .Where(x => x.DataAreaId == journal.DataAreaId && dimensionIds.Contains(x.InventDimId))
            .ToDictionaryAsync(x => x.InventDimId, ct);
        var presentedLines = lines.OrderBy(x => x.LineNum).Select(line =>
        {
            var dto = Present(line);
            if (dimensions.TryGetValue(line.InventDimId, out var dimension))
            {
                dto.InventSiteId = dimension.InventSiteId;
                dto.InventLocationId = dimension.InventLocationId;
                dto.WmsLocationId = dimension.WmsLocationId;
            }
            return dto;
        }).ToList();
        return new(200, new { header = Present(journal), lines = presentedLines });
    }

    public async Task<ConfirmationResult> PreviewAsync(long recId, CancellationToken ct)
    {
        var order = await FindOrderAsync(recId, ct);
        if (order == null) return new(404, null, "Sales order was not found in the selected company.");
        var lines = await db.Set<SalesLine>().AsNoTracking()
            .Where(x => x.DataAreaId == order.DataAreaId && x.SalesId == order.SalesId)
            .ToListAsync(ct);
        lines = lines.OrderBy(x => x.LineNum).ToList();
        var totals = await new SalesOrderTotals(db).CalculateAsync(order, lines, ct);
        var invoiceAccount = string.IsNullOrWhiteSpace(order.InvoiceAccount) ? order.CustAccount : order.InvoiceAccount;
        var header = Present(CreateJournal(order, lines, totals, string.Empty, DateTime.UtcNow.Date, invoiceAccount));
        var dimensionIds = lines.Select(x => x.InventDimId).Where(x => x != "").Distinct().ToList();
        var dimensions = await db.Set<InventDim>().AsNoTracking()
            .Where(x => x.DataAreaId == order.DataAreaId && dimensionIds.Contains(x.InventDimId))
            .ToDictionaryAsync(x => x.InventDimId, ct);
        var previewLines = lines.Select(line =>
        {
            var dto = Present(CreateLine(order, line, totals, string.Empty, DateTime.UtcNow.Date));
            // Preview journal lines are not persisted and all have RecId zero.
            dto.Id = line.RecId.ToString();
            if (dimensions.TryGetValue(line.InventDimId, out var dimension))
            {
                dto.InventSiteId = dimension.InventSiteId;
                dto.InventLocationId = dimension.InventLocationId;
                dto.WmsLocationId = dimension.WmsLocationId;
            }
            return dto;
        }).ToList();
        return new(200, new { header, lines = previewLines });
    }

    public async Task<ConfirmationResult> PostAsync(long recId, PostConfirmationRequest? request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request ?? new PostConfirmationRequest(), ct);
        if (!validation.IsValid)
            return new(400, null, validation.Errors[0].ErrorMessage);
        var confirmationDate = request?.ConfirmationDate?.Date ?? DateTime.UtcNow.Date;
        return await db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            var order = await FindOrderAsync(recId, ct);
            if (order == null) return new ConfirmationResult(404, null, "Sales order was not found in the selected company.");
            var requestId = request?.RequestId;
            if (requestId != null)
            {
                var previous = await db.Set<CustConfirmJour>().AsNoTracking()
                    .Where(x => x.DataAreaId == order.DataAreaId && x.SalesId == order.SalesId
                        && x.ParmId == requestId)
                    .OrderByDescending(x => x.RecId).FirstOrDefaultAsync(ct);
                if (previous != null)
                    return new ConfirmationResult(200, Present(previous), "Sales order confirmed.");
            }
            if (order.SalesStatus != SalesStatus.Backorder)
                return new ConfirmationResult(422, null, "Only an open sales order can be confirmed.");
            if (string.IsNullOrWhiteSpace(order.CustAccount) || string.IsNullOrWhiteSpace(order.CurrencyCode))
                return new ConfirmationResult(422, null, "Customer and currency are required for confirmation.");
            var customer = await db.Set<CustTable>().AsNoTracking().FirstOrDefaultAsync(
                x => x.DataAreaId == order.DataAreaId && x.AccountNum == order.CustAccount, ct);
            if (customer == null) return new ConfirmationResult(422, null, "The sales order customer was not found.");
            if (customer.Blocked == CustVendorBlocked.All)
                return new ConfirmationResult(422, null, "The customer is blocked for sales order confirmation.");
            var invoiceAccount = string.IsNullOrWhiteSpace(order.InvoiceAccount) ? order.CustAccount : order.InvoiceAccount;
            var invoiceCustomer = invoiceAccount == customer.AccountNum ? customer : await db.Set<CustTable>()
                .AsNoTracking().FirstOrDefaultAsync(x => x.DataAreaId == order.DataAreaId && x.AccountNum == invoiceAccount, ct);
            if (invoiceCustomer == null) return new ConfirmationResult(422, null, "The invoice customer was not found.");
            if (invoiceCustomer.Blocked == CustVendorBlocked.All)
                return new ConfirmationResult(422, null, "The invoice customer is blocked for sales order confirmation.");
            // D365 credit limit (Credit limit management module).
            CreditLimitManagement.CreditLimitResult credit;
            try
            {
                credit = await new CreditLimitManagement.CreditLimitCheck(db).CheckAsync(order.DataAreaId,
                    [customer.AccountNum, invoiceCustomer.AccountNum], CreditLimitManagement.CreditCheckPoint.SalesPosting,
                    confirmationDate, ct);
            }
            catch (SubledgerPostingException ex)
            {
                return new ConfirmationResult(422, null, ex.Message);
            }
            if (credit.Refused) return new ConfirmationResult(422, null, credit.Message);
            var lines = await db.Set<SalesLine>().AsNoTracking()
                .Where(x => x.DataAreaId == order.DataAreaId && x.SalesId == order.SalesId).ToListAsync(ct);
            lines = lines.OrderBy(x => x.LineNum).ToList();
            if (lines.Count == 0 || lines.Any(x => x.SalesStatus != SalesStatus.Backorder
                || x.SalesQty <= 0 || x.PriceUnit <= 0 || x.LineAmount < 0))
                return new ConfirmationResult(422, null,
                    "Confirmation requires open lines with valid quantity, price unit, and amount.");
            if (order.DiscPercent is < 0 or > 100 || lines.Any(x => x.LineDisc < 0
                || x.MultiLnDisc < 0 || x.LineDisc + x.MultiLnDisc > x.LineAmount))
                return new ConfirmationResult(422, null,
                    "Confirmation requires discounts within the sales line and order amounts.");
            var calculated = await new SalesOrderTotals(db).CalculateAsync(order, lines, ct);
            var confirmId = await NextAvailableConfirmIdAsync(order.DataAreaId, ct);
            var journal = CreateJournal(order, lines, calculated, confirmId, confirmationDate, invoiceAccount);
            journal.ParmId = requestId ?? string.Empty;
            db.Set<CustConfirmJour>().Add(journal);
            foreach (var line in lines)
                db.Set<CustConfirmTrans>().Add(CreateLine(order, line, calculated, confirmId, confirmationDate));
            if (order.DocumentStatus is DocumentStatus.None or DocumentStatus.Confirmation)
                order.DocumentStatus = DocumentStatus.Confirmation;
            await _unitOfWork.CompleteAsync(ct);
            await transaction.CommitAsync(ct);
            return new ConfirmationResult(200, Present(journal), "Sales order confirmed.");
        });
    }

    private Task<SalesTable?> FindOrderAsync(long recId, CancellationToken ct) => db.Set<SalesTable>()
        .SingleOrDefaultAsync(x => x.RecId == recId && x.DataAreaId == _company.GetDataAreaId(), ct);

    private async Task<string> NextAvailableConfirmIdAsync(string area, CancellationToken ct)
    {
        for (var attempt = 0; attempt < 10_000; attempt++)
        {
            var code = (await _numberSequences.NextAsync("CustConfirmJour", area, ct)).Code;
            if (!await db.Set<CustConfirmJour>().IgnoreQueryFilters().AsNoTracking()
                .AnyAsync(x => x.ConfirmId == code, ct)) return code;
        }
        throw new InvalidOperationException("The confirmation number sequence could not produce an unused ConfirmId.");
    }

    private static CustConfirmJour CreateJournal(SalesTable order, List<SalesLine> lines,
        SalesOrderTotals.Calculation totals, string confirmId, DateTime date, string invoiceAccount) => new()
    {
        DataAreaId = order.DataAreaId, ConfirmId = confirmId, ConfirmDocNum = confirmId,
        ConfirmDate = date, SalesId = order.SalesId, LanguageId = order.LanguageId,
        OrderAccount = order.CustAccount, InvoiceAccount = invoiceAccount, CustGroup = order.CustGroup,
        DeliveryPostalAddress = order.DeliveryPostalAddress, DeliveryName = order.DeliveryName,
        DlvMode = order.DlvMode, DlvTerm = order.DlvTerm, CurrencyCode = order.CurrencyCode,
        Payment = order.PaymTerm, DefaultDimension = order.DefaultDimension,
        ConfirmAmount = totals.Total, SalesBalance = totals.Subtotal,
        SumLineDisc = totals.LineDiscount + totals.MultiLineDiscount, EndDisc = totals.OrderDiscount,
        SumMarkup = totals.Charges, SumTax = totals.Tax, Qty = lines.Sum(x => x.SalesQty),
        CostValue = lines.Sum(x => x.CostPrice * x.SalesQty), InclTax = order.InclTax ? 1 : 0,
        CashDiscPercent = order.CashDiscPercent, WorkerSalesTaker = order.WorkerSalesTaker
    };

    private static CustConfirmTrans CreateLine(SalesTable order, SalesLine line, SalesOrderTotals.Calculation totals,
        string confirmId, DateTime date) => new()
    {
        DataAreaId = order.DataAreaId, ConfirmId = confirmId, ConfirmDate = date,
        SalesId = order.SalesId, OrigSalesId = order.SalesId, LineNum = line.LineNum,
        Name = line.Name, ItemId = line.ItemId, SalesUnit = line.SalesUnit,
        PriceUnit = line.PriceUnit, SalesPrice = line.SalesPrice,
        SalesMarkup = line.SalesMarkup + totals.LineCharges.GetValueOrDefault(line.RecId),
        StockedProduct = line.StockedProduct, InventDimId = line.InventDimId,
        InventTransId = line.InventTransId, DlvDate = line.ReceiptDateRequested,
        DlvTerm = line.DlvTerm, Qty = line.SalesQty, InventQty = line.QtyOrdered,
        LineAmount = Math.Max(0m, line.LineAmount - line.LineDisc - line.MultiLnDisc
            - totals.LineOrderDiscount.GetValueOrDefault(line.RecId)),
        LineDisc = line.LineDisc, LinePercent = line.LinePercent,
        DiscAmount = line.LineDisc + line.MultiLnDisc + totals.LineOrderDiscount.GetValueOrDefault(line.RecId),
        DiscPercent = line.LinePercent + line.MultiLnPercent,
        MultiLnDisc = line.MultiLnDisc, MultiLnPercent = line.MultiLnPercent,
        TaxGroup = line.TaxGroup, TaxItemGroup = line.TaxItemGroup,
        TaxAmount = totals.LineTax.GetValueOrDefault(line.RecId), CurrencyCode = line.CurrencyCode,
        DefaultDimension = line.DefaultDimension, SalesCategory = line.SalesCategory,
        SalesGroup = line.SalesGroup
    };

    private static ConfirmationHeaderDto Present(CustConfirmJour journal) => journal.Adapt<ConfirmationHeaderDto>();

    private static ConfirmationLineDto Present(CustConfirmTrans line) => line.Adapt<ConfirmationLineDto>();
}
