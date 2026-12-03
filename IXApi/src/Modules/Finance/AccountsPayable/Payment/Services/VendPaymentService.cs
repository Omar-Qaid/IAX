using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Administration.NumberSequences;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.AccountsPayable;

public sealed partial class VendPaymentService(IUnitOfWork work, ICurrentUserService user, ICompanyExecutionContext company,
    ISysNumberSequenceService numbers) : BaseService<VendTrans>(work, user), IVendPaymentService
{
    private DbContext Db => work.Context;
    public Task<PurchResult> PostAsync(VendPaymentPostDto input, CancellationToken ct) =>
        Db.Database.CreateExecutionStrategy().ExecuteAsync(() => PostCoreAsync(input, ct));

    private async Task<PurchResult> PostCoreAsync(VendPaymentPostDto input, CancellationToken ct)
    {
        var area = company.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return new(400, null, "A company must be selected.");
        if (!input.SettleAutomatically && !string.IsNullOrWhiteSpace(input.SettleInvoiceId))
            return new(400, null, "An on-account payment cannot also select an invoice for automatic settlement.");
        if (input.Amount <= 0 || decimal.Round(input.Amount, 4) != input.Amount || string.IsNullOrWhiteSpace(input.RequestId) || input.RequestId.Length > FieldLengths.PaymReference)
            return new(400, null, $"A positive payment and request identifier of at most {FieldLengths.PaymReference} characters are required.");
        var date = (input.PaymentDate ?? DateTime.UtcNow).Date;
        var support = new SubledgerPostingSupport(Db);
        await work.BeginTransactionAsync(ct);
        try
        {
            await support.LockAsync($"VendPaymentRequest:{area}:{input.RequestId}", ct);
            await support.LockAsync($"VendPayment:{area}:{input.VendAccount}", ct);

            // D365: a Bank-type method of payment supplies the bank
            // (its payment account) when the request names none. An explicit bank still wins.
            var bankAccountId = input.BankAccountId;
            if (!string.IsNullOrWhiteSpace(input.PaymMode))
            {
                var method = await Db.Set<VendPaymModeTable>().AsNoTracking()
                    .FirstOrDefaultAsync(x => x.DataAreaId == area && x.PaymMode == input.PaymMode, ct);
                // An unknown method is refused below, with the vendor default applied.
                if (method != null && string.IsNullOrWhiteSpace(bankAccountId))
                    bankAccountId = await support.PaymModeBankAccountAsync(area, method.AccountType, method.PaymentLedgerDimension, ct)
                        ?? string.Empty;
            }
            var bank = await Db.Set<BankAccountTable>().AsNoTracking().SingleOrDefaultAsync(x => x.DataAreaId == area && x.AccountId == bankAccountId, ct);
            var previous = await Db.Set<LedgerJournalTrans>().AsNoTracking().SingleOrDefaultAsync(x => x.DataAreaId == area
                && x.AccountType == LedgerJournalACType.Vend && x.PaymReference == input.RequestId
                && !Db.Set<LedgerJournalTable>().Any(h => h.DataAreaId == area && h.JournalNum == x.JournalNum && h.OriginalJournalNum != ""), ct);
            if (previous != null)
            {
                var bankMovement = await Db.Set<BankAccountTrans>().AsNoTracking().SingleOrDefaultAsync(x => x.DataAreaId == area
                    && x.SourceTableId == FinanceTableNumbers.LedgerJournalTrans && x.SourceRecId == previous.RecId, ct);
                if (previous.LedgerDimensionName != input.VendAccount || previous.AmountCurDebit != input.Amount
                    || bank == null || previous.OffsetLedgerDimension != bank.LedgerDimension || bankMovement?.AccountId != bankAccountId
                    || (input.PaymentDate.HasValue && previous.TransDate.Date != input.PaymentDate.Value.Date)
                    || (input.PaymMode != null && previous.PaymMode != input.PaymMode)
                    || (input.SettleInvoiceId != null && previous.MarkedInvoice != input.SettleInvoiceId))
                    return await Fail("The payment request identifier already belongs to a different payment.", ct);
                await work.CommitTransactionAsync(ct);
                return new(200, new { journalNum = previous.JournalNum, voucher = previous.Voucher, amount = previous.AmountCurDebit, unsettled = previous.RemainAmount }, "Vendor payment already posted.");
            }
            var vendor = await Db.Set<VendTable>().AsNoTracking().SingleOrDefaultAsync(x => x.DataAreaId == area && x.AccountNum == input.VendAccount, ct);
            if (vendor == null) return await Fail("The vendor was not found in the selected company.", ct);
            if (vendor.Blocked is CustVendBlocked.All or CustVendBlocked.Payment)
                return await Fail("Payments are blocked for this vendor.", ct);
            // The method of payment: the vendor's own default applies when the request names none,
            // as the free text invoice does with the customer's. An unknown method is refused
            // rather than stored as a string pointing at nothing.
            var paymMode = (input.PaymMode ?? vendor.PaymMode).Trim();
            var methodJournalName = string.Empty;
            if (paymMode.Length > 0)
            {
                var paymMethod = await Db.Set<VendPaymModeTable>().AsNoTracking()
                    .FirstOrDefaultAsync(x => x.DataAreaId == area && x.PaymMode == paymMode, ct);
                if (paymMethod == null)
                    return await Fail("The method of payment was not found in the selected company.", ct);
                methodJournalName = paymMethod.PaymJournalNameId?.Trim() ?? string.Empty;
            }
            if (bank == null || bank.LedgerDimension == 0 || bank.BankAccountStatus != BankAccountStatus.Active)
                return await Fail("An active bank account with a ledger account is required.", ct);
            var ledger = await support.LoadLedgerContextAsync(area, date,
                LedgerPostingModule.Vendor, user.GetCurrentUserId(), ct);
            var currency = string.IsNullOrWhiteSpace(vendor.Currency) ? ledger.Ledger.AccountingCurrency : vendor.Currency;
            // The bank account must hold the payment currency: translating the bank side as well
            // would be bank foreign-currency revaluation, which is a separate feature. Mirrors the
            // same guard on the customer payment.
            if (!string.IsNullOrWhiteSpace(bank.CurrencyCode) && bank.CurrencyCode != currency)
                return await Fail("The bank account currency must match the payment currency; bank currency conversion is not supported.", ct);
            // The payment translates at its own date's rate, through the same shared translation
            // the vendor invoice uses. The invoice translated at its date's rate, so settling a
            // foreign-currency invoice realizes the difference between the two.
            var translation = await SubledgerCurrencyTranslation.LoadAsync(Db, area, ledger.Ledger, currency, date, ct);
            var bankAccount = await support.LoadDimensionAsync(area, bank.LedgerDimension, "bank", ct);
            var invoices = await (from open in Db.Set<VendTransOpen>() join trans in Db.Set<VendTrans>() on open.RefRecId equals trans.RecId
                where open.DataAreaId == area && trans.DataAreaId == area && open.AccountNum == input.VendAccount && trans.AccountNum == input.VendAccount
                    && open.AmountCur < 0 && trans.CurrencyCode == currency
                    // D365: an invoice from the invoice register is paid only once the approval journal approves it.
                    && trans.Approved == NoYes.Yes
                select new
                {
                    Open = open,
                    Trans = trans,
                    IsPrepayment = Db.Set<VendInvoiceJour>().Any(x => x.DataAreaId == area
                        && x.InvoiceAccount == trans.AccountNum && x.InvoiceId == trans.Invoice && x.LedgerVoucher == trans.Voucher
                        && x.Prepayment == NoYes.Yes)
                }).ToListAsync(ct);
            // Posting an on-account payment is independent from settling the open transactions.
            if (!input.SettleAutomatically) invoices.Clear();
            if (!string.IsNullOrWhiteSpace(input.SettleInvoiceId))
            {
                invoices = invoices.Where(x => x.Trans.Invoice == input.SettleInvoiceId).ToList();
                if (invoices.Count == 0) return await Fail("The selected invoice has no open balance for this vendor and currency.", ct);
            }
            else
                invoices.RemoveAll(x => x.IsPrepayment);

            DimensionAttributeValueCombination vendorAccount;
            PurchPrepayTable? prepaymentDefinition = null;
            var prepayment = invoices.FirstOrDefault(x => x.IsPrepayment);
            if (prepayment != null)
            {
                if (invoices.Count != 1 || input.Amount > -prepayment.Open.AmountCur || decimal.Round(input.Amount, 2) != input.Amount)
                    return await Fail("Select one prepayment invoice and pay no more than its open balance.", ct);
                var originalVoucher = prepayment.Trans.Voucher;
                var accounts = await (from journal in Db.Set<GeneralJournalEntry>()
                    join line in Db.Set<GeneralJournalAccountEntry>() on journal.RecId equals line.GeneralJournalEntry
                    where journal.DataAreaId == area && line.DataAreaId == area && journal.SubledgerVoucher == originalVoucher
                        && line.PostingType == LedgerPostingType.VendBalance && line.AccountingCurrencyAmount < 0
                    select line.LedgerDimension).ToListAsync(ct);
                if (accounts.Count != 1) return await Fail("The original prepayment liability account could not be identified.", ct);
                vendorAccount = await support.LoadDimensionAsync(area, accounts[0], "original prepayment liability", ct);
                var purchaseId = await Db.Set<VendInvoiceJour>().Where(x => x.DataAreaId == area && x.InvoiceAccount == input.VendAccount
                    && x.InvoiceId == prepayment.Trans.Invoice && x.LedgerVoucher == originalVoucher && x.Prepayment == NoYes.Yes)
                    .Select(x => x.PurchId).SingleAsync(ct);
                prepaymentDefinition = await Db.Set<PurchPrepayTable>().SingleOrDefaultAsync(x => x.DataAreaId == area && x.PurchTable == purchaseId, ct);
                if (prepaymentDefinition == null) return await Fail("The purchase order prepayment definition was not found.", ct);
            }
            else
                vendorAccount = await support.ResolveVendorSummaryAsync(area, vendor, ct);
            // One open row per installment on a payment schedule: the rows together must equal what is left.
            if (invoices.GroupBy(x => x.Trans).Any(g => g.Sum(x => x.Open.AmountCur) != g.Key.AmountCur - g.Key.SettleAmountCur
                || g.Sum(x => x.Open.AmountMst) != g.Key.AmountMst - g.Key.SettleAmountMst))
                return await Fail("Vendor open balances require reconciliation before settlement.", ct);
            var journalNum = (await numbers.NextAsync("LedgerJournalTable", area, ct)).Code;
            LedgerJournalName? journalSetup = null;
            var voucherSequence = "Voucher";
            // D365: the method of payment's payment journal name comes first, then the bank's.
            var journalNameId = methodJournalName.Length > 0 ? methodJournalName : bank.VendPaymentJournalName;
            if (!string.IsNullOrWhiteSpace(journalNameId))
            {
                journalSetup = await Db.Set<LedgerJournalName>().SingleOrDefaultAsync(x => x.DataAreaId == area && x.JournalName == journalNameId && !x.IsDeleted && x.IsActive, ct);
                if (journalSetup == null || journalSetup.JournalType != LedgerJournalType.Payment)
                    return await Fail(methodJournalName.Length > 0
                        ? $"The payment journal name '{journalNameId}' of method of payment '{paymMode}' must be an active vendor disbursement journal."
                        : "The bank vendor-payment journal name must be an active vendor disbursement journal.", ct);
                var configuredSequence = await Db.Set<SysNumberSequence>().SingleOrDefaultAsync(x => x.DataAreaId == area && x.RecId == journalSetup.NumberSequenceTable && !x.IsDeleted && x.IsActive, ct);
                if (configuredSequence == null) return await Fail("The vendor-payment journal voucher sequence is unavailable.", ct);
                voucherSequence = configuredSequence.NumberSequence;
            }
            var voucher = (await numbers.NextAsync(voucherSequence, area, ct)).Code;
            var payment = new VendTrans { DataAreaId = area, AccountNum = vendor.AccountNum, TransDate = date, DueDate = date,
                Voucher = voucher, Txt = $"Vendor payment {journalNum}", CurrencyCode = currency, AmountCur = input.Amount,
                AmountMst = translation.ToAccounting(input.Amount),
                TransType = LedgerTransType.Payment };
            Db.Add(payment);
            await work.CompleteAsync(ct);
            var remaining = input.Amount;
            // What the cleared invoices were carried at in the accounting currency, accumulated at
            // each invoice's own posted rate. The payment arrives at its own rate, so the two
            // disagree whenever the rate moved, and that difference is the realized gain or loss.
            // Record the realized accounting adjustment on each settled invoice as well as in GL.
            var settledAccounting = 0m;
            // Cash discount taken per discount account, so a voucher covering invoices on
            // different discount codes credits each configured account for its own share.
            var discountsByAccount = new Dictionary<long, decimal>();
            var vendorTaxReversals = new List<(string Code, string Group, string ItemGroup, decimal Rate, TaxDirection Direction, decimal Base, decimal Tax)>();
            foreach (var invoice in invoices.OrderBy(x => x.Open.DueDate).ThenBy(x => x.Trans.RecId).ThenBy(x => x.Open.RecId))
            {
                if (remaining == 0) break;
                if (invoice.Trans.TransDate.Date > date) return await Fail("A payment cannot settle a future-dated invoice.", ct);

                // A cash discount is taken only when the payment arrives in time and covers the
                // whole invoice less the discount: a part payment earns no discount. Payable
                // amounts are credits, so the resolver is given the open magnitude.
                var openAmount = -invoice.Open.AmountCur;
                var terms = await Foundation.CashDiscount.CashDiscountResolver.ResolveAsync(Db, area,
                    invoice.Trans.CashDiscCode,
                    invoice.Trans.CashDiscBaseDate == default ? invoice.Trans.TransDate : invoice.Trans.CashDiscBaseDate,
                    openAmount, ct);
                var discount = 0m;
                if (terms.Applies
                    && Foundation.CashDiscount.CashDiscountCalculator.IsWithinPeriod(date, terms.DiscountDate)
                    && remaining >= openAmount - terms.PossibleAmount)
                {
                    if (terms.Discount!.CashDiscLedgerDimension == 0)
                        return await Fail($"Cash discount '{terms.Discount.CashDiscCode}' has no ledger account configured.", ct);
                    discount = terms.PossibleAmount;
                    // D365 TaxParameters.ReverseOnCashDisc: the tax share of the discount reverses the
                    // invoice's input tax (its tax rows carry the invoice voucher, as debits).
                    var discountTax = 0m;
                    var reverseAll = (await Tax.TaxParametersService.PeekAsync(Db, area, ct))?.ReverseOnCashDisc == NoYes.Yes;
                    var reversingGroups = await support.TaxGroupsReversingOnCashDiscAsync(area, ct);
                    if ((reverseAll || reversingGroups.Count > 0) && openAmount != 0m)
                    {
                        var invoiceTax = await Db.Set<TaxTrans>().AsNoTracking()
                            .Where(x => x.DataAreaId == area && x.Voucher == invoice.Trans.Voucher && x.TaxAmountCur != 0m).ToListAsync(ct);
                        var invoiceAmount = -invoice.Trans.AmountCur;
                        foreach (var row in invoiceTax.Where(r => reverseAll || reversingGroups.Contains(r.TaxGroup)))
                        {
                            var tax = decimal.Round(row.TaxAmountCur * discount / invoiceAmount, 2, MidpointRounding.AwayFromZero);
                            var taxBase = decimal.Round(row.TaxBaseAmountCur * discount / invoiceAmount, 2, MidpointRounding.AwayFromZero);
                            if (tax == 0m) continue;
                            vendorTaxReversals.Add((row.TaxCode, row.TaxGroup, row.TaxItemGroup, row.TaxValue, row.TaxDirection, taxBase, tax));
                            discountTax += tax;
                        }
                    }
                    discountsByAccount[terms.Discount.CashDiscLedgerDimension] =
                        discountsByAccount.GetValueOrDefault(terms.Discount.CashDiscLedgerDimension) + discount - discountTax;
                }

                // The invoice is cleared by the full open amount; only the cash reduces what the
                // payment has left to apply.
                var settled = discount > 0m ? openAmount : Math.Min(remaining, openAmount);
                var cash = settled - discount;
                // As in D365, an unrealized revaluation is reversed before the invoice settles, so the realized
                // difference below is measured against the invoice's original accounting value.
                if (invoice.Trans.VendExchAdjustmentUnrealized != 0m || invoice.Trans.ReportingExchAdjustmentUnrealized != 0m)
                    await new CurrencyRevaluation.VendCurrencyRevaluationService(_unitOfWork, _currentUser, numbers)
                        .ReverseForSettlementAsync(area, invoice.Trans, invoice.Open, date, ct);
                // The payable clears at the accounting value the invoice itself carried, while the
                // cash and discount leave at the payment date's rate. The difference between the
                // two is the realized exchange gain or loss on this settlement.
                // An open row settled in full gives up exactly what it carries, so installment rounding never strands.
                var invoiceAccounting = settled == openAmount ? -invoice.Open.AmountMst
                    : invoice.Trans.AmountCur == 0m
                    ? settled
                    : decimal.Round(settled * Math.Abs(invoice.Trans.AmountMst / invoice.Trans.AmountCur), 2, MidpointRounding.AwayFromZero);
                var paidAccounting = translation.ToAccounting(cash) + translation.ToAccounting(discount);
                invoice.Trans.VendExchAdjustmentRealized += invoiceAccounting - paidAccounting;
                settledAccounting += invoiceAccounting;
                Db.Add(new VendSettlement { DataAreaId = area, AccountNum = vendor.AccountNum, InvoiceTransRecId = invoice.Trans.RecId,
                    PaymentTransRecId = payment.RecId, TransDate = date, Voucher = voucher, AmountCur = settled,
                    TransOpen = invoice.Open.RecId, DueDate = invoice.Open.DueDate,
                    // The accounting amount the reversal restores from, so it must be what was
                    // actually taken off the transaction rather than the transaction amount.
                    AmountMst = invoiceAccounting,
                    UtilizedCashDisc = discount,
                    // Marks the match as in force, so VendSettlementReversalService can reverse it once.
                    ExchAdjustment = invoiceAccounting - paidAccounting, CanBeReversed = NoYes.Yes });
                invoice.Trans.SettleAmountCur -= settled;
                invoice.Trans.SettleAmountMst -= invoiceAccounting;
                invoice.Open.AmountCur += settled;
                invoice.Open.AmountMst += invoiceAccounting;
                if (invoice.Open.AmountCur == 0)
                {
                    Db.Remove(invoice.Open);
                    if (invoice.Trans.SettleAmountCur == invoice.Trans.AmountCur) invoice.Trans.Closed = date;
                }
                payment.SettleAmountCur += cash;
                payment.SettleAmountMst += translation.ToAccounting(cash);
                remaining -= cash;
            }
            var totalDiscount = discountsByAccount.Values.Sum();
            if (prepaymentDefinition != null)
                prepaymentDefinition.PrepayApplicationRemaining += input.Amount - remaining;
            if (remaining == 0) payment.Closed = date;
            else VendorOpenBalance.Add(Db, payment);
            Db.Add(new LedgerJournalTable { DataAreaId = area, JournalNum = journalNum, JournalName = journalSetup?.JournalName ?? "VendPaym", NumberSequenceTable = journalSetup?.NumberSequenceTable ?? 0, Name = $"Vendor payment {vendor.AccountNum}",
                JournalType = LedgerJournalType.Payment, NumOfLines = 1, CurrencyCode = currency, JournalTotalCredit = input.Amount,
                JournalTotalDebit = input.Amount, OffsetAccountType = LedgerJournalACType.Bank, OffsetLedgerDimension = bank.LedgerDimension,
                Posted = NoYes.Yes, PostedDateTime = DateTime.UtcNow });
            var journalLine = new LedgerJournalTrans { DataAreaId = area, JournalNum = journalNum, LineNum = 1, Voucher = voucher, TransDate = date,
                Company = area, AccountType = LedgerJournalACType.Vend, LedgerDimension = vendorAccount.RecId, LedgerDimensionName = vendor.AccountNum,
                AmountCurDebit = input.Amount, CurrencyCode = currency, OffsetAccountType = LedgerJournalACType.Bank, OffsetLedgerDimension = bank.LedgerDimension,
                OffsetCompany = area, Txt = $"Payment to {vendor.AccountNum}", DocumentNum = journalNum, DocumentDate = date, VendTransId = payment.RecId,
                MarkedInvoice = input.SettleInvoiceId ?? "", PaymMode = paymMode, PaymReference = input.RequestId, RemainAmount = remaining };
            Db.Add(journalLine);
            var entry = support.NewEntry(area, journalNum, voucher, date, ledger);
            Db.Add(entry);
            await work.CompleteAsync(ct);
            // Dr the vendor for everything cleared, Cr Bank for the cash, Cr each configured
            // cash-discount account for the discount taken. With no discount this is the
            // Dr Vendor / Cr Bank pair it has always been.
            // The vendor line discharges the payable at the accounting value the invoices carried,
            // plus any unapplied cash at the payment's own rate. Bank and cash discount leave at
            // the payment date's rate. When those rates differ the accounting amounts no longer
            // cancel, and the remainder is the realized exchange difference.
            var vendorAccounting = settledAccounting + translation.ToAccounting(remaining);
            var vendorReporting = settledAccounting + translation.ToReporting(remaining);
            var bankAccounting = -translation.ToAccounting(input.Amount);
            var bankReporting = -translation.ToReporting(input.Amount);
            Db.AddRange(
                SubledgerPostingSupport.AccountEntry(area, entry.RecId, vendorAccount, LedgerPostingType.VendBalance,
                    input.Amount + totalDiscount, vendorAccounting, vendorReporting, journalLine.Txt, 0, currency),
                SubledgerPostingSupport.AccountEntry(area, entry.RecId, bankAccount, LedgerPostingType.Bank,
                    -input.Amount, bankAccounting, bankReporting, journalLine.Txt, 0, currency));
            var plugAccounting = vendorAccounting + bankAccounting;
            var plugReporting = vendorReporting + bankReporting;
            foreach (var (discountDimension, discountAmount) in discountsByAccount)
            {
                var discountAccount = await support.LoadDimensionAsync(area, discountDimension, "cash discount", ct);
                var discountAccounting = -translation.ToAccounting(discountAmount);
                var discountReporting = -translation.ToReporting(discountAmount);
                plugAccounting += discountAccounting;
                plugReporting += discountReporting;
                Db.Add(SubledgerPostingSupport.AccountEntry(area, entry.RecId, discountAccount,
                    LedgerPostingType.CashDiscount, -discountAmount, discountAccounting, discountReporting,
                    $"Cash discount {vendor.AccountNum}", 0, currency));
            }
            // Tax share of the discount: credit the input tax account and record the reversal.
            foreach (var reversal in vendorTaxReversals)
            {
                var table = await Db.Set<TaxTable>().AsNoTracking().SingleAsync(x => x.DataAreaId == area && x.TaxCode == reversal.Code, ct);
                var group = await Db.Set<TaxLedgerAccountGroup>().AsNoTracking()
                    .SingleOrDefaultAsync(x => x.DataAreaId == area && x.TaxAccountGroup == table.TaxAccountGroup, ct);
                if (group?.TaxIncomingLedgerDimension is not > 0)
                    return await Fail($"Purchase input tax account is missing for tax code '{reversal.Code}'.", ct);
                var inputTax = await support.LoadDimensionAsync(area, group.TaxIncomingLedgerDimension.Value, "purchase input tax", ct);
                var taxAccounting = -translation.ToAccounting(reversal.Tax);
                var taxReporting = -translation.ToReporting(reversal.Tax);
                plugAccounting += taxAccounting;
                plugReporting += taxReporting;
                Db.Add(SubledgerPostingSupport.AccountEntry(area, entry.RecId, inputTax, LedgerPostingType.Tax,
                    -reversal.Tax, taxAccounting, taxReporting, $"Purchase input tax {reversal.Code} on cash discount", 0, currency));
                Db.Add(new TaxTrans
                {
                    DataAreaId = area, TransDate = date, Voucher = voucher, TaxCode = reversal.Code, TaxGroup = reversal.Group,
                    TaxItemGroup = reversal.ItemGroup, TaxValue = reversal.Rate, TaxDirection = reversal.Direction,
                    SourceCurrencyCode = currency, CurrencyCode = currency,
                    SourceBaseAmountCur = -reversal.Base, SourceTaxAmountCur = -reversal.Tax,
                    TaxBaseAmountCur = -reversal.Base, TaxAmountCur = -reversal.Tax,
                    TaxBaseAmount = -translation.ToAccounting(reversal.Base), TaxAmount = taxAccounting,
                    TaxBaseAmountRep = -translation.ToReporting(reversal.Base), TaxAmountRep = taxReporting
                });
            }
            // Derived from the posted lines rather than from the per-invoice differences, so the
            // voucher balances to the cent regardless of per-amount rounding. A positive plug means
            // the payable discharged was carried above what the cash cost, which is a gain; the
            // balancing entry is its negation, so a gain posts as a credit.
            if (plugAccounting != 0m || plugReporting != 0m)
            {
                var isGain = plugAccounting > 0m;
                var gainLossAccount = await support.ResolveRealizedGainLossAsync(area, ledger.Ledger.RecId,
                    currency, isGain, ct);
                Db.Add(SubledgerPostingSupport.AccountEntry(area, entry.RecId, gainLossAccount,
                    isGain ? LedgerPostingType.ExchRateGain : LedgerPostingType.ExchRateLoss,
                    0m, -plugAccounting, -plugReporting,
                    $"Realized exchange difference {vendor.AccountNum}", 0m, currency));
            }
            Db.Add(new SubledgerVoucherGeneralJournalEntry { DataAreaId = area, GeneralJournalEntry = entry.RecId, Voucher = voucher, VoucherDataAreaId = area, AccountingDate = date });
            Db.Add(new BankAccountTrans { DataAreaId = area, AccountId = bank.AccountId, TransDate = date, Voucher = voucher, Txt = journalLine.Txt,
                LedgerTransType = LedgerTransType.Payment, CurrencyCode = currency, BankTransCurrencyCode = currency, AmountCur = -input.Amount,
                AmountMst = bankAccounting, AmountReportingCurrency = bankReporting, BankTransAmountCur = -input.Amount, LedgerDimension = bank.LedgerDimension,
                SourceTableId = FinanceTableNumbers.LedgerJournalTrans, SourceRecId = journalLine.RecId, PaymentMode = paymMode, PaymReference = input.RequestId });
            await work.CompleteAsync(ct);
            await work.CommitTransactionAsync(ct);
            return new(200, new { journalNum, voucher, amount = input.Amount, unsettled = remaining }, "Vendor payment posted.");
        }
        catch (SubledgerPostingException ex) { return await Fail(ex.Message, ct); }
        catch { await work.RollbackTransactionAsync(ct); Db.ChangeTracker.Clear(); throw; }
    }

    private async Task<PurchResult> Fail(string message, CancellationToken ct)
    {
        await work.RollbackTransactionAsync(ct);
        Db.ChangeTracker.Clear();
        return new(422, null, message);
    }
}
