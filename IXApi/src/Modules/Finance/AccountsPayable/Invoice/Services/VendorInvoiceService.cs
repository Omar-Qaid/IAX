using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Administration.NumberSequences;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.AccountsPayable;

/// <summary>
/// Vendor invoice (financial update). Received receipt portions become Purchased at the invoiced
/// cost, the vendor liability is recorded in VendTrans, and the voucher debits the purchase
/// inventory-receipt account and credits the vendor summary account from posting profiles.
/// Receipt-before-invoice is enforced with receipt-line quantity links and input-tax snapshots.
/// Charges and receipt-accrual reversal are separate posting concerns.
/// </summary>
public sealed partial class VendorInvoiceService : BaseService<VendInvoiceJour>, IVendorInvoiceService
{
    private readonly ICompanyExecutionContext _company;
    private readonly ISysNumberSequenceService _numbers;
    private readonly IValidator<VendorInvoicePostDto>? _validator;

    private DbContext Db => _unitOfWork.Context;

    public VendorInvoiceService(
        IUnitOfWork unitOfWork,
        ICurrentUserService currentUser,
        ICompanyExecutionContext company,
        ISysNumberSequenceService numbers,
        IValidator<VendorInvoicePostDto>? validator = null)
        : base(unitOfWork, currentUser)
    {
        _company = company;
        _numbers = numbers;
        _validator = validator;
    }

    public VendorInvoiceService(
        IUnitOfWork unitOfWork,
        ICompanyExecutionContext company,
        ISysNumberSequenceService numbers,
        IValidator<VendorInvoicePostDto>? validator = null)
        : this(unitOfWork, new NullCurrentUserService(company), company, numbers, validator)
    {
    }

    private sealed class NullCurrentUserService(ICompanyExecutionContext company) : ICurrentUserService
    {
        public string GetCurrentUserId() => string.Empty;
        public string GetOwnerAccountId() => string.Empty;
        public string GetDataAreaId() => company.GetDataAreaId();
    }

    public Task<PurchResult> PostAsync(long recId, VendorInvoicePostDto input, CancellationToken ct) =>
        Db.Database.CreateExecutionStrategy().ExecuteAsync(() => PostCoreAsync(recId, input, ct));

    private async Task<PurchResult> PostCoreAsync(long recId, VendorInvoicePostDto input, CancellationToken ct)
    {
        var area = _company.GetDataAreaId();
        var validation = await (_validator ?? new VendorInvoicePostDtoValidator()).ValidateAsync(input, ct);
        if (!validation.IsValid) return new(400, null, validation.Errors[0].ErrorMessage);
        var date = (input.InvoiceDate ?? DateTime.UtcNow).Date;
        var support = new SubledgerPostingSupport(Db);
        await _unitOfWork.BeginTransactionAsync(ct);
        try
        {
            var order = await Db.Set<PurchTable>().FirstOrDefaultAsync(x => x.RecId == recId && x.DataAreaId == area, ct);
            if (order == null) return await Fail(404, "Purchase order was not found in the selected company.", ct);
            if (order.PurchaseType == PurchaseType.ReturnItem)
                return await Fail(422, "Vendor return orders are credited through the return order credit note.", ct);
            await support.LockAsync($"PurchDocument:{area}:{order.PurchId}", ct);
            var vendorInvoiceId = input.InvoiceId.Trim();
            await support.LockAsync($"VendInvoice:{area}:{order.InvoiceAccount}:{vendorInvoiceId}".ToUpperInvariant(), ct);
            // D365 VendParameters.CheckInvoice decides whether a used invoice number is refused.
            var numberCheck = await VendInvoiceNumberCheck.CheckAsync(Db, area, order.InvoiceAccount, vendorInvoiceId,
                (input.InvoiceDate ?? DateTime.UtcNow).Date, ct);
            if (numberCheck.Refusal != null) return await Fail(422, numberCheck.Refusal, ct);

            var vendor = await Db.Set<VendTable>().AsNoTracking()
                .FirstOrDefaultAsync(x => x.DataAreaId == area && x.AccountNum == order.InvoiceAccount, ct);
            if (vendor == null) return await Fail(422, "The invoice vendor was not found.", ct);
            if (vendor.Blocked is CustVendBlocked.All or CustVendBlocked.Invoicing)
                return await Fail(422, "The vendor is blocked for invoicing.", ct);

            var dueDate = date;
            if (!string.IsNullOrWhiteSpace(order.Payment))
            {
                var term = await Db.Set<PaymTerm>().AsNoTracking()
                    .SingleOrDefaultAsync(x => x.DataAreaId == area && x.PaymTermId == order.Payment, ct);
                if (term == null) return await Fail(422, "The purchase order payment terms were not found in this company.", ct);
                try { dueDate = await IAX.IXApi.Modules.Finance.Foundation.PaymentTerms.PaymentDueDateCalculator.CalculateAsync(Db, area, date, term, ct); }
                catch (InvalidOperationException ex) { return await Fail(422, ex.Message, ct); }
            }
            var context = await support.LoadLedgerContextAsync(area, date,
                LedgerPostingModule.Vendor, _currentUser.GetCurrentUserId(), ct);
            if (string.IsNullOrWhiteSpace(order.CurrencyCode))
                return await Fail(422, "The purchase order has no currency.", ct);
            // The order's amounts translate at the invoice date's rate. Inventory value is kept in
            // the accounting currency, so each line's cost is translated BEFORE it is written to
            // InventTrans and InventSum - otherwise a foreign-currency purchase would store
            // foreign-currency amounts as inventory cost and corrupt later cost settlement.
            SubledgerCurrencyTranslation translation;
            try
            {
                translation = await SubledgerCurrencyTranslation.LoadAsync(Db, area, context.Ledger,
                    order.CurrencyCode, date, ct);
            }
            catch (SubledgerPostingException ex) { return await Fail(422, ex.Message, ct); }
            var vendorAccount = await support.ResolveVendorSummaryAsync(area, vendor, ct);
            var internalId = (await _numbers.NextAsync("VendInvoiceJour", area, ct)).Code;
            var entry = support.NewEntry(area, internalId, internalId, date, context);
            entry.DocumentNumber = vendorInvoiceId;
            Db.Add(entry);
            await _unitOfWork.CompleteAsync(ct);

            var sourceAccounting = new PurchaseSourceAccounting(Db);
            var held = await Db.Set<VendInvoiceInfoTable>().SingleOrDefaultAsync(x => x.DataAreaId == area
                && x.InvoiceAccount == order.InvoiceAccount && x.Num == vendorInvoiceId, ct);
            var sourceHeader = held?.SourceDocumentHeader ?? await sourceAccounting.HeaderAsync(area, FinanceTableNumbers.VendInvoiceJour, ct);
            decimal total = 0m, totalQty = 0m, totalTax = 0m;
            foreach (var request in input.Lines)
            {
                var line = await Db.Set<PurchLine>().FirstOrDefaultAsync(x => x.RecId == request.PurchLineRecId
                    && x.DataAreaId == area && x.PurchId == order.PurchId, ct);
                if (line == null) return await Fail(404, $"Purchase line {request.PurchLineRecId} was not found.", ct);
                var boundaryError = await IAX.IXApi.Modules.Finance.Inventory.InventoryFinancialBoundary.CheckAsync(Db, area, line.ItemId, date, ct);
                if (boundaryError != null) return await Fail(422, boundaryError, ct);
                if (request.Qty <= 0) return await Fail(422, "The invoice quantity must be greater than zero.", ct);
                if (request.Qty > line.RemainPurchFinancial)
                    return await Fail(422, $"Invoice quantity for item {line.ItemId} exceeds the uninvoiced quantity {line.RemainPurchFinancial}.", ct);
                var model = await support.ResolveItemModelPolicyAsync(area, line.ItemId, ct)
                    ?? throw new SubledgerPostingException("The item model group is required.");
                // D365 "Receiving requirements": when Yes, only received quantity can be invoiced.
                // When No, the invoice first uses received, uninvoiced quantity and updates the rest
                // directly from ordered to purchased, without a product receipt.
                var receivedNotInvoiced = line.RemainPurchFinancial - line.RemainPurchPhysical;
                var directQty = Math.Max(0m, request.Qty - receivedNotInvoiced);
                if (directQty > 0 && model.MandatoryReceive == NoYes.Yes)
                    return await Fail(422, $"Invoice quantity for item {line.ItemId} exceeds the received, uninvoiced quantity {receivedNotInvoiced}.", ct);
                var unitPrice = request.UnitPrice ?? line.PurchPrice;
                if (unitPrice < 0) return await Fail(422, "The invoice price cannot be negative.", ct);
                var matchError = await ValidatePriceMatchAsync(area, order, line, request.Qty, unitPrice, ct);
                if (matchError != null) return await Fail(422, matchError, ct);
                var inventQty = request.Qty == line.RemainPurchFinancial
                    ? line.RemainInventFinancial
                    : decimal.Round(request.Qty * line.QtyOrdered / line.PurchQty, 6);
                var amount = decimal.Round(request.Qty * unitPrice / (line.PriceUnit > 0 ? line.PriceUnit : 1m), 2, MidpointRounding.AwayFromZero);
                // The cost that goes into inventory is the accounting-currency amount, because
                // InventTrans.CostAmountPosted and InventSum.PostedValue are kept in that currency
                // and every later settlement reads them.
                var accountingAmount = translation.ToAccounting(amount);
                // The inventory quantity taken directly from ordered supply; the rest comes from receipts.
                var directInventQty = directQty == 0m ? 0m
                    : directQty == request.Qty ? inventQty
                    : decimal.Round(inventQty * directQty / request.Qty, 6);
                var receivedInventQty = inventQty - directInventQty;

                var receiptMatches = new Dictionary<long, decimal>();
                if (model.StockedProduct == NoYes.Yes)
                {
                var origin = await Db.Set<InventTransOrigin>().FirstOrDefaultAsync(x => x.DataAreaId == area
                    && x.InventTransId == line.InventTransId && x.ReferenceId == order.PurchId
                    && x.ReferenceCategory == InventRefType.PurchaseOrder, ct);
                if (origin == null) return await Fail(422, $"Inventory origin is missing for item {line.ItemId}.", ct);
                var received = (await Db.Set<InventTrans>().Where(x => x.DataAreaId == area && x.InventTransOrigin == origin.RecId
                    && x.StatusReceipt == StatusReceipt.Received).ToListAsync(ct)).OrderBy(x => x.RecId).ToList();
                if (received.Sum(x => x.Qty) < receivedInventQty)
                    return await Fail(422, $"Received inventory does not cover the invoice for item {line.ItemId}.", ct);

                var left = receivedInventQty;
                decimal physicalReleased = 0m;
                // The invoiced amount is allocated across the received transactions cumulatively, so
                // the last one carries the rounding remainder and the CostAmountPosted rows sum back
                // to the accounting amount that InventSum.PostedValue and the ledger entry carry.
                decimal allocatedQty = 0m, allocatedCost = 0m;

                foreach (var source in received)
                {
                    if (left <= 0) break;
                    var take = Math.Min(source.Qty, left);
                    var receipt = await Db.Set<VendPackingSlipTrans>().SingleOrDefaultAsync(x => x.DataAreaId == area
                        && x.InternalPackingSlipId == source.PackingSlipId && x.InventTransId == line.InventTransId
                        && x.OrigPurchId == order.PurchId && x.InventDimId == source.InventDimId, ct);
                    if (receipt == null) return await Fail(422, "The received inventory has no matching product-receipt line.", ct);
                    receiptMatches[receipt.RecId] = receiptMatches.GetValueOrDefault(receipt.RecId) + take;
                    // The taken share of the receipt's provisional value, with the remainder keeping
                    // the exact complement, so splitting a receipt neither creates nor loses physical
                    // value and a fully invoiced receipt releases exactly what it recorded.
                    var takenPhysical = take == source.Qty ? source.CostAmountPhysical
                        : decimal.Round(source.CostAmountPhysical * take / source.Qty, 4, MidpointRounding.AwayFromZero);
                    if (take < source.Qty)
                    {
                        var remainder = source.Qty - take;
                        Db.Set<InventTrans>().Add(new InventTrans
                        {
                            DataAreaId = source.DataAreaId, InventTransOrigin = source.InventTransOrigin, ItemId = source.ItemId,
                            InventDimId = source.InventDimId, Qty = remainder, StatusReceipt = StatusReceipt.Received,
                            StatusIssue = StatusIssue.None, ValueOpen = InventTransOpen.Yes, CurrencyCode = source.CurrencyCode,
                            DateExpected = source.DateExpected, DatePhysical = source.DatePhysical, DateStatus = source.DateStatus,
                            DateInvent = source.DateInvent, PackingSlipId = source.PackingSlipId, VoucherPhysical = source.VoucherPhysical,
                            CostAmountPhysical = source.CostAmountPhysical - takenPhysical
                        });
                    }
                    physicalReleased += takenPhysical;
                    source.Qty = take;
                    source.CostAmountPhysical = takenPhysical;
                    source.StatusReceipt = StatusReceipt.Purchased;
                    source.DateFinancial = date;
                    source.DateStatus = date;
                    source.InvoiceId = internalId;
                    source.Voucher = internalId;
                    allocatedQty += take;
                    var cumulativeCost = allocatedQty == inventQty ? accountingAmount
                        : decimal.Round(accountingAmount * allocatedQty / inventQty, 4, MidpointRounding.AwayFromZero);
                    source.CostAmountPosted = cumulativeCost - allocatedCost;
                    allocatedCost = cumulativeCost;
                    left -= take;
                }

                // Receiving requirements = No: the rest goes from ordered (or registered) supply straight
                // to purchased, as D365 does when an invoice is posted without a product receipt.
                var fromRegistered = 0m;
                if (directInventQty > 0)
                {
                    var supply = (await Db.Set<InventTrans>().Where(x => x.DataAreaId == area && x.InventTransOrigin == origin.RecId
                        && (x.StatusReceipt == StatusReceipt.Ordered || x.StatusReceipt == StatusReceipt.Registered)).ToListAsync(ct))
                        .OrderByDescending(x => x.StatusReceipt == StatusReceipt.Registered).ThenBy(x => x.RecId).ToList();
                    if (supply.Sum(x => x.Qty) < directInventQty)
                        return await Fail(422, $"Ordered inventory does not cover the invoice for item {line.ItemId}.", ct);
                    var directLeft = directInventQty;
                    foreach (var source in supply)
                    {
                        if (directLeft <= 0) break;
                        var take = Math.Min(source.Qty, directLeft);
                        if (take < source.Qty)
                            Db.Set<InventTrans>().Add(new InventTrans
                            {
                                DataAreaId = source.DataAreaId, InventTransOrigin = source.InventTransOrigin, ItemId = source.ItemId,
                                InventDimId = source.InventDimId, Qty = source.Qty - take, StatusReceipt = source.StatusReceipt,
                                StatusIssue = StatusIssue.None, ValueOpen = InventTransOpen.Yes, CurrencyCode = source.CurrencyCode,
                                DateExpected = source.DateExpected, DateStatus = source.DateStatus
                            });
                        if (source.StatusReceipt == StatusReceipt.Registered) fromRegistered += take;
                        source.Qty = take;
                        source.StatusReceipt = StatusReceipt.Purchased;
                        source.DatePhysical = date;
                        source.DateFinancial = date;
                        source.DateStatus = date;
                        source.DateInvent = date;
                        source.InvoiceId = internalId;
                        source.Voucher = internalId;
                        source.ValueOpen = InventTransOpen.Yes;
                        allocatedQty += take;
                        var cumulativeCost = allocatedQty == inventQty ? accountingAmount
                            : decimal.Round(accountingAmount * allocatedQty / inventQty, 4, MidpointRounding.AwayFromZero);
                        source.CostAmountPosted = cumulativeCost - allocatedCost;
                        allocatedCost = cumulativeCost;
                        directLeft -= take;
                    }
                    var countError = await IAX.IXApi.Modules.Finance.Inventory.InventoryCountProtection.CheckAsync(Db, area, line.ItemId, line.InventDimId, ct);
                    if (countError != null) return await Fail(422, countError, ct);
                }

                var summary = await Db.Set<InventSum>().SingleOrDefaultAsync(x => x.DataAreaId == area
                    && x.ItemId == line.ItemId && x.InventDimId == line.InventDimId, ct);
                if (summary == null) return await Fail(422, $"Inventory summary is missing for item {line.ItemId}.", ct);
                summary.Received -= receivedInventQty;
                summary.Ordered -= directInventQty - fromRegistered;
                summary.Registered -= fromRegistered;
                summary.PhysicalInvent += directInventQty;
                summary.PostedQty += inventQty;
                summary.PhysicalValue -= physicalReleased;
                summary.PostedValue += accountingAmount;
                if (directInventQty > 0)
                {
                    summary.AvailPhysical = summary.PhysicalInvent - summary.ReservPhysical - summary.Picked;
                    summary.AvailOrdered = summary.AvailPhysical + summary.Ordered - summary.OnOrder - summary.ReservOrdered;
                    summary.LastUpdDatePhysical = date;
                }

                }
                if (model.StockedProduct != NoYes.Yes)
                {
                    var receipts = await Db.Set<VendPackingSlipTrans>().Where(x => x.DataAreaId == area && x.OrigPurchId == order.PurchId
                        && x.InventTransId == line.InventTransId).OrderBy(x => x.RecId).ToListAsync(ct);
                    // Only the received part is matched to service receipts; a direct part has none.
                    var leftQty = request.Qty - directQty;
                    foreach (var receipt in receipts)
                    {
                        if (leftQty <= 0) break;
                        var matched = await Db.Set<VendInvoicePackingSlipQuantityMatch>().Where(x => x.DataAreaId == area && x.PackingSlipTransRecId == receipt.RecId).Select(x => x.Quantity).ToListAsync(ct);
                        var take = Math.Min(leftQty, receipt.Qty - matched.Sum());
                        if (take <= 0) continue;
                        receiptMatches[receipt.RecId] = take;
                        leftQty -= take;
                    }
                    if (leftQty > 0) return await Fail(422, "Service receipt snapshots do not cover the invoice quantity.", ct);
                }
                line.RemainPurchFinancial -= request.Qty;
                // The directly invoiced quantity is also physically updated now.
                line.RemainPurchPhysical -= directQty;
                line.RemainInventPhysical = Math.Max(0m, line.RemainInventPhysical - directInventQty);
                line.RemainInventFinancial = Math.Max(0m, line.RemainInventFinancial - inventQty);
                if (line.RemainPurchFinancial <= 0 && line.RemainPurchPhysical <= 0) line.PurchStatus = PurchStatus.Invoiced;

                var vendorScope = await support.VendorScopeAsync(area, order.InvoiceAccount.Length > 0 ? order.InvoiceAccount : order.OrderAccount, ct);
                // D365: a stocked item posts the invoice to inventory only when the model group posts
                // financial inventory; otherwise, like a non-stocked item, to purchase expenditure.
                var postsInventoryValue = model.StockedProduct == NoYes.Yes && model.PostOnHandFinancial == NoYes.Yes;
                var inventoryAccount = await support.ResolveInventPostingAsync(area, line.ItemId,
                    postsInventoryValue ? InventAccountType.PurchReceipt : InventAccountType.PurchConsump, ct,
                    custVendAccount: vendorScope.Account, custVendGroup: vendorScope.Group, taxGroupId: line.TaxGroup);
                Db.Add(translation.AccountEntry(area, entry.RecId, inventoryAccount, LedgerPostingType.PurchReceipt, amount,
                    $"Purchase {order.PurchId} item {line.ItemId}", inventQty));

                var pendingSource = held == null ? null : await Db.Set<VendInvoiceInfoLine>().SingleOrDefaultAsync(x => x.DataAreaId == area
                    && x.ParmId == held.ParmId && x.OrigPurchId == order.PurchId && x.InventTransId == line.InventTransId, ct);
                var sourceLineId = pendingSource?.SourceDocumentLine ?? await sourceAccounting.LineAsync(area, sourceHeader, FinanceTableNumbers.VendInvoiceTrans, request.Qty, date, ct);
                var invoiceLine = new VendInvoiceTrans
                {
                    SourceDocumentLine = sourceLineId, DataAreaId = area, InvoiceId = vendorInvoiceId, InternalInvoiceId = internalId, InvoiceDate = date,
                    PurchId = order.PurchId, LineNum = line.LineNumber, ItemId = line.ItemId, Qty = request.Qty,
                    InventQty = inventQty, PurchUnit = line.PurchUnit, PurchPrice = unitPrice, PriceUnit = line.PriceUnit,
                    LineAmount = amount, CurrencyCode = order.CurrencyCode, TaxGroup = line.TaxGroup, TaxItemGroup = line.TaxItemGroup,
                    InventTransId = line.InventTransId, InventDimId = line.InventDimId
                };
                Db.Add(invoiceLine);
                await _unitOfWork.CompleteAsync(ct);
                foreach (var (receiptId, matchedInventQty) in receiptMatches)
                {
                    var match = new VendInvoicePackingSlipQuantityMatch { DataAreaId = area, InvoiceTransRecId = invoiceLine.RecId,
                        PackingSlipTransRecId = receiptId, InventQuantity = model.StockedProduct == NoYes.Yes ? matchedInventQty : 0m,
                        Quantity = model.StockedProduct == NoYes.Yes ? matchedInventQty * request.Qty / inventQty : matchedInventQty };
                    await new PurchaseReceiptAccrualPosting(Db, _currentUser.GetCurrentUserId())
                        .ReverseAsync(area, match, entry.RecId, context.Ledger.AccountingCurrency, ct);
                    Db.Add(match);
                }
                totalTax += await new PurchaseTaxPosting(Db).PostAsync(area, invoiceLine, entry.RecId, translation, ct);
                await sourceAccounting.CaptureAsync(area, entry, sourceHeader, sourceLineId, ct);
                total += amount;
                totalQty += request.Qty;
            }

            // Order charges post here, before the vendor entry, so a charge the vendor bills is part
            // of what is owed and its input tax joins the voucher's tax.
            var charges = await new PurchaseChargePosting(Db).PostAsync(area, order, entry.RecId, vendorInvoiceId,
                internalId, date, translation, support, ct);
            total += charges.ChargedToVendor;
            totalTax += charges.Tax;

            // Derived from the lines already translated, so the accounting currency balances even
            // when each line rounded independently.
            var vendorEntry = translation.BalancingEntry(area, entry.RecId, vendorAccount,
                LedgerPostingType.VendBalance, -(total + totalTax), $"Vendor invoice {vendorInvoiceId}", 0m);
            Db.Add(vendorEntry);
            var totalAccounting = vendorEntry.AccountingCurrencyAmount;
            Db.Add(new SubledgerVoucherGeneralJournalEntry
            {
                DataAreaId = area, GeneralJournalEntry = entry.RecId, Voucher = internalId,
                VoucherDataAreaId = area, AccountingDate = date
            });
            var vendorTransaction = new VendTrans
            {
                DataAreaId = area, AccountNum = order.InvoiceAccount, TransDate = date, Voucher = internalId,
                Invoice = vendorInvoiceId, Txt = $"Purchase {order.PurchId}", CurrencyCode = order.CurrencyCode,
                AmountCur = -(total + totalTax), AmountMst = totalAccounting, DueDate = dueDate, TransType = LedgerTransType.Purch,
                // The order's cash discount code travels to the transaction, which is where
                // settlement reads it from.
                CashDiscCode = order.CashDisc,
                CashDiscBaseDate = order.CashDiscBaseDate == default ? date : order.CashDiscBaseDate
            };
            Db.Set<VendTrans>().Add(vendorTransaction);
            await _unitOfWork.CompleteAsync(ct);
            // Terms with a payment schedule give one open row per installment, each with its own due date (D365).
            foreach (var installment in await IAX.IXApi.Modules.Finance.Foundation.PaymentTerms.PaymentScheduleOpenRows.SplitAsync(
                         Db, area, order.Payment, dueDate, vendorTransaction.AmountCur, vendorTransaction.AmountMst,
                         vendorTransaction.AmountMst, ct, -totalTax))
                Db.Add(new VendTransOpen
                {
                    DataAreaId = area, AccountNum = vendorTransaction.AccountNum, RefRecId = vendorTransaction.RecId,
                    TransDate = date, DueDate = installment.DueDate, AmountCur = installment.AmountCur, AmountMst = installment.AmountMst
                });
            Db.Set<VendInvoiceJour>().Add(new VendInvoiceJour
            {
                DataAreaId = area, InvoiceId = vendorInvoiceId, InternalInvoiceId = internalId, InvoiceDate = date,
                PurchId = order.PurchId, OrderAccount = order.OrderAccount, InvoiceAccount = order.InvoiceAccount,
                CurrencyCode = order.CurrencyCode, LedgerVoucher = internalId, Qty = totalQty,
                // SalesBalance is the line total; the charges have their own subtotal.
                SourceDocumentHeader = sourceHeader, SalesBalance = total - charges.ChargedToVendor,
                SumMarkup = charges.ChargedToVendor, SumMarkupMst = translation.ToAccounting(charges.ChargedToVendor),
                SumTax = totalTax, InvoiceAmount = total + totalTax, DueDate = dueDate
            });

            var lines = await Db.Set<PurchLine>().Where(x => x.DataAreaId == area && x.PurchId == order.PurchId
                && x.PurchStatus != PurchStatus.Canceled).ToListAsync(ct);
            if (lines.All(x => x.RemainPurchFinancial <= 0 && x.RemainPurchPhysical <= 0))
                order.PurchStatus = PurchStatus.Invoiced;
            order.DocumentStatus = DocumentStatus.Invoice;
            await _unitOfWork.CompleteAsync(ct);
            var headerSourceLine = await sourceAccounting.LineAsync(area, sourceHeader, FinanceTableNumbers.VendInvoiceJour, 0m, date, ct);
            await sourceAccounting.CaptureAsync(area, entry, sourceHeader, headerSourceLine, ct);
            await sourceAccounting.VerifyBalancedAsync(entry, ct);
            await _unitOfWork.CommitTransactionAsync(ct);
            return new(200, new { invoiceId = vendorInvoiceId, voucher = internalId, amount = total + totalTax, tax = totalTax, qty = totalQty },
                "Vendor invoice posted.");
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

    /// <summary>
    /// Price totals matching: the invoiced net amount for a quantity is compared with the amount
    /// that quantity was ordered at, and the difference may not exceed
    /// <see cref="VendParameters.TotalPriceTolerancePercentage"/>. The quantity side of a three-way
    /// policy is the received-and-uninvoiced check the caller already made.
    /// Gated as D365 gates it: <see cref="VendParameters.UseInvoiceMatching"/> switches matching off
    /// entirely, <see cref="VendParameters.UseTotalPriceMatching"/> switches off this comparison, and
    /// the effective policy is the company <see cref="VendParameters.MatchingPolicy"/> unless the
    /// vendor or item overrides it under <see cref="VendParameters.MatchingPolicyAllowOverride"/>.
    /// </summary>
    /// <returns>The refusal message, or null when the line matches.</returns>
    private async Task<string?> ValidatePriceMatchAsync(string area, PurchTable order, PurchLine line,
        decimal quantity, decimal unitPrice, CancellationToken ct)
    {
        var parameters = await Db.Set<VendParameters>().AsNoTracking()
            .Where(x => x.DataAreaId == area).OrderBy(x => x.Key).FirstOrDefaultAsync(ct);
        // No parameters row means the field defaults, which are the behavior predating these fields.
        if (parameters != null && parameters.UseInvoiceMatching == NoYes.No) return null;

        var itemPolicy = await Db.Set<InventTable>().AsNoTracking()
            .SingleAsync(x => x.DataAreaId == area && x.ItemId == line.ItemId, ct);
        var vendorPolicy = await Db.Set<VendTable>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.AccountNum == order.InvoiceAccount)
            .Select(x => x.MatchingPolicy).FirstOrDefaultAsync(ct);
        // The company policy is the default; the vendor and the item override it only when allowed.
        // Between those two, either one requiring a match is enough: D365 settles that with policy
        // rows for a vendor-and-item combination, which are not modelled, so rather than invent a
        // precedence this stays monotonic and only ever adds matching.
        var overridable = parameters == null || parameters.MatchingPolicyAllowOverride == NoYes.Yes;
        var matched = (overridable
                && (itemPolicy.MatchingPolicy is MatchingPolicy.TwoWay or MatchingPolicy.ThreeWay
                    || vendorPolicy is MatchingPolicy.TwoWay or MatchingPolicy.ThreeWay))
            || parameters?.MatchingPolicy is MatchingPolicy.TwoWay or MatchingPolicy.ThreeWay;
        if (!matched || unitPrice == line.PurchPrice) return null;

        var priceUnit = line.PriceUnit > 0 ? line.PriceUnit : 1m;

        // Net unit price (extended price) matching, D365 USEEXTENDEDPRICEMATCHING: the invoice's
        // net *unit* price against the ordered one, where price totals matching below compares the
        // net *amount* for the quantity. The two are independent gates in D365, so an order whose
        // unit price is within tolerance can still fail the totals check, and vice versa.
        if (parameters?.UseExtendedPriceMatching == NoYes.Yes)
        {
            var failure = ExtendedPriceFailure(parameters, line, unitPrice, priceUnit);
            if (failure != null) return failure;
        }

        if (parameters != null && parameters.UseTotalPriceMatching == NoYes.No) return null;

        var ordered = decimal.Round(quantity * line.PurchPrice / priceUnit, 2, MidpointRounding.AwayFromZero);
        var invoiced = decimal.Round(quantity * unitPrice / priceUnit, 2, MidpointRounding.AwayFromZero);
        var tolerance = parameters?.TotalPriceTolerancePercentage ?? 0m;
        if (tolerance > 0m && ordered != 0m)
        {
            var variance = Math.Abs(invoiced - ordered) * 100m / Math.Abs(ordered);
            if (variance <= tolerance) return null;
            return $"Invoice price for item {line.ItemId} differs from the purchase order by "
                + $"{decimal.Round(variance, 2, MidpointRounding.AwayFromZero)}%, which exceeds the "
                + $"configured match tolerance of {tolerance}%.";
        }
        // A zero tolerance, or an ordered amount of zero to measure against, requires an exact match.
        return $"Invoice price for item {line.ItemId} is {unitPrice} against the ordered "
            + $"{line.PurchPrice} under the configured matching policy, and no price match tolerance is configured.";
    }

    /// <summary>
    /// Compares the invoice's net unit price with the ordered one and names the tolerance it broke,
    /// or returns null when it is within tolerance.
    /// </summary>
    /// <remarks>
    /// D365 holds both a percentage (<c>EXTENDEDPRICETOLERANCEPERCENTAGE</c>) and an absolute
    /// amount (<c>EXTENDEDPRICETOLERANCEAMOUNT</c>). Each applies only when configured above zero,
    /// and <b>any configured tolerance that is exceeded fails the match</b> rather than either one
    /// alone being enough to pass. That is the conservative reading: it only ever adds matching, the
    /// same principle the vendor-and-item policy precedence follows above, so a company cannot widen
    /// its effective tolerance by configuring a second one. With neither configured the unit price
    /// must match exactly, which mirrors how a zero totals tolerance behaves.
    /// </remarks>
    private static string? ExtendedPriceFailure(VendParameters parameters, PurchLine line,
        decimal unitPrice, decimal priceUnit)
    {
        var orderedUnit = line.PurchPrice / priceUnit;
        var invoicedUnit = unitPrice / priceUnit;
        var difference = Math.Abs(invoicedUnit - orderedUnit);
        var percentage = parameters.ExtendedPriceTolerancePercentage;
        var absolute = parameters.ExtendedPriceToleranceAmount;

        if (percentage <= 0m && absolute <= 0m)
            return $"Invoice net unit price for item {line.ItemId} is {invoicedUnit} against the "
                + $"ordered {orderedUnit}, and no net unit price tolerance is configured.";
        if (absolute > 0m && difference > absolute)
            return $"Invoice net unit price for item {line.ItemId} differs from the purchase order by "
                + $"{decimal.Round(difference, 6, MidpointRounding.AwayFromZero)}, which exceeds the "
                + $"configured net unit price tolerance of {absolute}.";
        if (percentage > 0m && orderedUnit != 0m)
        {
            var variance = difference * 100m / Math.Abs(orderedUnit);
            if (variance > percentage)
                return $"Invoice net unit price for item {line.ItemId} differs from the purchase order by "
                    + $"{decimal.Round(variance, 2, MidpointRounding.AwayFromZero)}%, which exceeds the "
                    + $"configured net unit price tolerance of {percentage}%.";
        }
        // An ordered unit price of zero cannot carry a percentage, so only the amount tolerance
        // above can have cleared it; that is deliberate rather than a silent pass.
        return null;
    }

    private async Task<PurchResult> Fail(int status, string message, CancellationToken ct)
    {
        await _unitOfWork.RollbackTransactionAsync(ct);
        Db.ChangeTracker.Clear();
        return new(status, null, message);
    }
}
