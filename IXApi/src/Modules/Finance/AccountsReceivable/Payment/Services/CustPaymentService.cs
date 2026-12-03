using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Administration.NumberSequences;
using IAX.IXApi.Modules.Finance.AccountsReceivable.Settlement;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Services;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable.Payment;

/// <summary>
/// Customer payment journal (CycleSalesorder.md Phase 9 / ARTables.md §10). Posts a CustPayment
/// LedgerJournalTable/Trans, the customer credit (CustTrans), Dr Bank / Cr Customer summary, and
/// settles the payment against the selected invoice (or the oldest open invoices) through
/// CustSettlement and CustTransOpen. Any unsettled remainder stays open on the payment.
/// Settlement changes the open receivable only — never invoiced sales quantities.
/// </summary>
public sealed partial class CustPaymentService : BaseService<CustTrans>, ICustPaymentService
{
    private readonly ICompanyExecutionContext _company;
    private readonly ISysNumberSequenceService _numbers;

    public CustPaymentService(
        IUnitOfWork unitOfWork,
        ICurrentUserService currentUser,
        ICompanyExecutionContext company,
        ISysNumberSequenceService numbers)
        : base(unitOfWork, currentUser)
    {
        _company = company;
        _numbers = numbers;
    }

    public CustPaymentService(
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

    private DbContext Db => _unitOfWork.Context;
    private IUnitOfWork unitOfWork => _unitOfWork;
    private ICompanyExecutionContext company => _company;
    private ISysNumberSequenceService numbers => _numbers;

    /// <summary>
    /// Active bank accounts of the current company, for the payment journal's bank lookup.
    /// </summary>
    public async Task<CustPaymentResult> ListBankAccountsAsync(CancellationToken ct)
    {
        var area = _company.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return new(400, null, "A company must be selected.");
        var rows = await Db.Set<BankAccountTable>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.BankAccountStatus == BankAccountStatus.Active)
            .OrderBy(x => x.AccountId)
            .Select(x => new { x.AccountId, x.Name, x.CurrencyCode })
            .ToListAsync(ct);
        return new(200, rows, string.Empty);
    }

    public Task<CustPaymentResult> PostAsync(CustPaymentPostDto input, CancellationToken ct) =>
        Db.Database.CreateExecutionStrategy().ExecuteAsync(() => PostCoreAsync(input, ct));

    private async Task<CustPaymentResult> PostCoreAsync(CustPaymentPostDto input, CancellationToken ct)
    {
        var area = company.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return new(400, null, "A company must be selected.");
        if (input.Amount <= 0 || decimal.Round(input.Amount, 4) != input.Amount) return new(400, null, "The payment amount must be positive with at most four decimals.");
        if (input.Prepayment && !string.IsNullOrWhiteSpace(input.SettleInvoiceId))
            return new(422, null, "Post the customer prepayment before selecting an invoice to settle.");
        if (input.RequestId?.Length > FieldLengths.PaymReference)
            return new(400, null, $"The payment request ID must not exceed {FieldLengths.PaymReference} characters.");
        var date = (input.PaymentDate ?? DateTime.UtcNow).Date;
        var support = new SubledgerPostingSupport(Db);
        await unitOfWork.BeginTransactionAsync(ct);
        try
        {
            if (!string.IsNullOrWhiteSpace(input.RequestId))
                await support.LockAsync($"CustPaymentRequest:{area}:{input.RequestId}", ct);
            var customer = await Db.Set<CustTable>().AsNoTracking()
                .FirstOrDefaultAsync(x => x.DataAreaId == area && x.AccountNum == input.CustAccount, ct);
            await support.LockCustomerSettlementAsync(area, customer?.AccountNum ?? input.CustAccount, ct);

            // D365: the method of payment must exist, and a Bank-type method supplies the bank
            // (its payment account) when the request names none. An explicit bank still wins.
            var bankAccountId = input.BankAccountId;
            var methodJournalName = string.Empty;
            var discGraceDays = 0;
            if (!string.IsNullOrWhiteSpace(input.PaymMode))
            {
                var method = await Db.Set<CustPaymModeTable>().AsNoTracking()
                    .FirstOrDefaultAsync(x => x.DataAreaId == area && x.PaymMode == input.PaymMode, ct);
                if (method == null)
                    return await Fail(422, $"Method of payment '{input.PaymMode}' was not found in this company.", ct);
                methodJournalName = method.PaymJournalNameId?.Trim() ?? string.Empty;
                discGraceDays = Math.Max(0, method.DiscGraceDays);
                if (string.IsNullOrWhiteSpace(bankAccountId))
                    bankAccountId = await support.PaymModeBankAccountAsync(area, method.AccountType, method.PaymentLedgerDimension, ct)
                        ?? string.Empty;
            }
            if (!string.IsNullOrWhiteSpace(input.RequestId))
            {
                var previous = await Db.Set<LedgerJournalTrans>().AsNoTracking().FirstOrDefaultAsync(x => x.DataAreaId == area
                    && x.AccountType == LedgerJournalACType.Cust && x.PaymReference == input.RequestId, ct);
                if (previous != null)
                {
                    var priorBank = await Db.Set<BankAccountTable>().AsNoTracking().SingleOrDefaultAsync(x => x.DataAreaId == area && x.AccountId == bankAccountId, ct);
                    var priorMovement = await Db.Set<BankAccountTrans>().AsNoTracking().SingleOrDefaultAsync(x => x.DataAreaId == area
                        && x.SourceTableId == FinanceTableNumbers.LedgerJournalTrans && x.SourceRecId == previous.RecId, ct);
                    if (previous.LedgerDimensionName != input.CustAccount || previous.AmountCurCredit != input.Amount
                        || previous.Prepayment != (input.Prepayment ? NoYes.Yes : NoYes.No)
                        || priorBank == null || previous.OffsetLedgerDimension != priorBank.LedgerDimension
                        || priorMovement?.AccountId != bankAccountId
                        || (input.PaymentDate.HasValue && previous.TransDate.Date != input.PaymentDate.Value.Date)
                        || (input.PaymMode != null && previous.PaymMode != input.PaymMode)
                        || (input.SettleInvoiceId != null && previous.MarkedInvoice != input.SettleInvoiceId))
                        return await Fail(422, "The payment request ID already belongs to a different payment.", ct);
                    await unitOfWork.CommitTransactionAsync(ct);
                    return new(200, new { journalNum = previous.JournalNum, voucher = previous.Voucher, amount = previous.AmountCurCredit },
                        "Customer payment already posted for this request.");
                }
            }

            if (customer == null) return await Fail(422, "The customer was not found in the selected company.", ct);
            if (customer.Blocked == CustVendorBlocked.All)
                return await Fail(422, "Payments are blocked for this customer.", ct);
            var bank = await Db.Set<BankAccountTable>().AsNoTracking()
                .FirstOrDefaultAsync(x => x.DataAreaId == area && x.AccountId == bankAccountId, ct);
            if (bank == null || bank.LedgerDimension == 0)
                return await Fail(422, "The bank account was not found or has no ledger account.", ct);
            if (bank.BankAccountStatus != BankAccountStatus.Active)
                return await Fail(422, "The selected bank account is not active.", ct);

            var ledger = await support.LoadLedgerContextAsync(area, date,
                LedgerPostingModule.Customer, _currentUser.GetCurrentUserId(), ct);
            string? postingProfile = null;
            if (input.Prepayment)
            {
                var parameters = await Db.Set<CustParameters>().AsNoTracking()
                    .SingleOrDefaultAsync(x => x.DataAreaId == area, ct);
                postingProfile = parameters?.PrepaymentPostingProfile;
                if (string.IsNullOrWhiteSpace(postingProfile))
                    return await Fail(422, "Configure a customer prepayment posting profile before posting.", ct);
                if (parameters!.TaxOnPrepayment == NoYes.Yes)
                    return await Fail(422, "Customer prepayment tax posting is not supported.", ct);
            }
            var customerAccount = await support.ResolveCustomerSummaryAsync(area, postingProfile, customer, ct);
            var bankAccount = await support.LoadDimensionAsync(area, bank.LedgerDimension, "bank", ct);
            var currency = string.IsNullOrWhiteSpace(customer.CurrencyCode) ? ledger.Ledger.AccountingCurrency : customer.CurrencyCode;
            // The bank account must hold the payment currency: translating the bank side as well
            // would be bank foreign-currency revaluation, which is a separate feature.
            if (!string.IsNullOrWhiteSpace(bank.CurrencyCode) && bank.CurrencyCode != currency)
                return await Fail(422, "The bank account currency must match the payment currency; bank currency conversion is not supported.", ct);
            // The payment translates at its own date's rate, through the same shared translation
            // the sales invoice uses. The invoice translated at its date's rate, so settling a
            // foreign-currency invoice realizes the difference between the two.
            var translation = await SubledgerCurrencyTranslation.LoadAsync(Db, area, ledger.Ledger, currency, date, ct);
            // D365: the method of payment's payment journal name names the journal and its voucher series.
            var journalName = "CustPaym";
            var voucherSequence = "Voucher";
            if (methodJournalName.Length > 0)
            {
                var journalSetup = await Db.Set<LedgerJournalName>().AsNoTracking().SingleOrDefaultAsync(x => x.DataAreaId == area && x.JournalName == methodJournalName && !x.IsDeleted && x.IsActive, ct);
                if (journalSetup == null || journalSetup.JournalType != LedgerJournalType.CustPayment)
                    return await Fail(422, $"The payment journal name '{methodJournalName}' of method of payment '{input.PaymMode}' must be an active customer payment journal.", ct);
                var sequence = await Db.Set<SysNumberSequence>().AsNoTracking().SingleOrDefaultAsync(x => x.DataAreaId == area && x.RecId == journalSetup.NumberSequenceTable && !x.IsDeleted && x.IsActive, ct);
                if (sequence == null)
                    return await Fail(422, $"The voucher series of payment journal name '{methodJournalName}' is unavailable.", ct);
                journalName = journalSetup.JournalName;
                voucherSequence = sequence.NumberSequence;
            }
            var journalNum = (await numbers.NextAsync("LedgerJournalTable", area, ct)).Code;
            var voucher = (await numbers.NextAsync(voucherSequence, area, ct)).Code;

            var paymentTrans = new CustTrans
            {
                DataAreaId = area, AccountNum = customer.AccountNum, OrderAccount = customer.AccountNum, TransDate = date,
                Voucher = voucher, DocumentNum = journalNum, DocumentDate = date, Txt = $"Customer payment {journalNum}",
                TransType = LedgerTransType.Payment, CurrencyCode = currency, AmountCur = -input.Amount,
                AmountMst = translation.ToAccounting(-input.Amount),
                ReportingCurrencyAmount = translation.ToReporting(-input.Amount), DueDate = date,
                PaymMode = input.PaymMode ?? string.Empty, PaymReference = input.RequestId ?? string.Empty,
                PostingProfile = postingProfile ?? string.Empty, Prepayment = input.Prepayment ? NoYes.Yes : NoYes.No
            };
            Db.Set<CustTrans>().Add(paymentTrans);
            await unitOfWork.CompleteAsync(ct);

            // Settle against the selected invoice, otherwise the oldest open invoices first.
            var openInvoices = await (from open in Db.Set<CustTransOpen>()
                                      join trans in Db.Set<CustTrans>() on open.RefRecId equals trans.RecId
                                      where open.DataAreaId == area && open.AccountNum == customer.AccountNum
                                          && trans.DataAreaId == area && trans.AccountNum == customer.AccountNum
                                          && !input.Prepayment && trans.Prepayment == NoYes.No && open.AmountCur > 0
                                          && trans.CurrencyCode == currency
                                      select new { Open = open, Trans = trans }).ToListAsync(ct);
            // D365 AutoSettle: the request decides when it says; otherwise the AR parameter does.
            var settleAutomatically = input.SettleAutomatically
                ?? await Db.Set<CustParameters>().AsNoTracking().Where(x => x.DataAreaId == area)
                    .Select(x => (NoYes?)x.AutoSettle).FirstOrDefaultAsync(ct) != NoYes.No;
            if (!settleAutomatically) openInvoices.Clear();
            else if (!string.IsNullOrWhiteSpace(input.SettleInvoiceId))
            {
                openInvoices = openInvoices.Where(x => x.Trans.Invoice == input.SettleInvoiceId).ToList();
                if (openInvoices.Count == 0)
                    return await Fail(422, $"Invoice '{input.SettleInvoiceId}' has no open balance for this customer.", ct);
            }
            // An invoice on a payment schedule has one open row per installment: the rows together must equal
            // what is left of the transaction.
            if (openInvoices.GroupBy(x => x.Trans).Any(g => g.Sum(x => x.Open.AmountCur) != g.Key.AmountCur - g.Key.SettleAmountCur
                || g.Sum(x => x.Open.AmountMst) != g.Key.AmountMst - g.Key.SettleAmountMst
                || g.Sum(x => x.Open.ReportingCurrencyAmount) != g.Key.ReportingCurrencyAmount
                    - CustSettlementRestore.ReportingSettled(g.Key, g.Select(x => x.Open))))
                return await Fail(422, "Customer open balances require reconciliation before settlement.", ct);
            var remaining = input.Amount;
            var settled = new List<object>();
            var settlementVoucher = string.Empty;
            // Cash discount taken per discount account, so a voucher covering invoices on
            // different discount codes debits each configured account for its own share.
            var discountsByAccount = new Dictionary<long, decimal>();
            // D365 TaxParameters.ReverseOnCashDisc: the tax share of a cash discount reverses the invoice's sales tax.
            var reverseTaxOnDiscount = (await Tax.TaxParametersService.PeekAsync(Db, area, ct))?.ReverseOnCashDisc == NoYes.Yes;
            var reversingGroups = await support.TaxGroupsReversingOnCashDiscAsync(area, ct);
            var taxReversals = new List<(string Code, string Group, string ItemGroup, decimal Rate, TaxDirection Direction, decimal Base, decimal Tax)>();
            // Accounting-currency totals, needed because the receivable clears at the invoice's
            // rate while the cash arrives at the payment's: the gap is the realized difference.
            var settledAccounting = 0m;
            var settledReporting = 0m;
            var realizedExchange = 0m;
            foreach (var invoice in openInvoices.OrderBy(x => x.Open.DueDate).ThenBy(x => x.Trans.RecId).ThenBy(x => x.Open.RecId))
            {
                if (remaining <= 0) break;
                if (invoice.Trans.TransDate.Date > date)
                    return await Fail(422, "A payment cannot settle a future-dated invoice.", ct);

                // A cash discount is taken only when the payment arrives in time and covers the
                // whole invoice less the discount: a part payment earns no discount.
                var terms = await Foundation.CashDiscount.CashDiscountResolver.ResolveAsync(Db, area,
                    invoice.Trans.CashDiscCode,
                    invoice.Trans.CashDiscBaseDate == default ? invoice.Trans.TransDate : invoice.Trans.CashDiscBaseDate,
                    invoice.Open.AmountCur, ct);
                var discount = 0m;
                if (terms.Applies
                    && // D365 DiscGraceDays: the method of payment grants the discount this many days after its date.
                    Foundation.CashDiscount.CashDiscountCalculator.IsWithinPeriod(date, terms.DiscountDate.AddDays(discGraceDays))
                    && remaining >= invoice.Open.AmountCur - terms.PossibleAmount)
                {
                    if (terms.Discount!.CashDiscLedgerDimension == 0)
                        return await Fail(422, $"Cash discount '{terms.Discount.CashDiscCode}' has no ledger account configured.", ct);
                    discount = terms.PossibleAmount;
                    var discountTax = 0m;
                    if ((reverseTaxOnDiscount || reversingGroups.Count > 0) && invoice.Trans.AmountCur != 0m)
                    {
                        // The invoice's sales tax rows carry its tax as credits (negative amounts).
                        var invoiceTax = await Db.Set<TaxTrans>().AsNoTracking()
                            .Where(x => x.DataAreaId == area && x.Voucher == invoice.Trans.Invoice && x.TaxAmountCur != 0m)
                            .ToListAsync(ct);
                        foreach (var row in invoiceTax.Where(r => reverseTaxOnDiscount || reversingGroups.Contains(r.TaxGroup)))
                        {
                            var share = discount / invoice.Trans.AmountCur;
                            var tax = decimal.Round(-row.TaxAmountCur * share, 2, MidpointRounding.AwayFromZero);
                            var taxBase = decimal.Round(-row.TaxBaseAmountCur * share, 2, MidpointRounding.AwayFromZero);
                            if (tax == 0m) continue;
                            taxReversals.Add((row.TaxCode, row.TaxGroup, row.TaxItemGroup, row.TaxValue, row.TaxDirection, taxBase, tax));
                            discountTax += tax;
                        }
                    }
                    discountsByAccount[terms.Discount.CashDiscLedgerDimension] =
                        discountsByAccount.GetValueOrDefault(terms.Discount.CashDiscLedgerDimension) + discount - discountTax;
                }

                // The invoice is cleared by the full open amount; only the cash reduces what the
                // payment has left to apply.
                var settle = discount > 0m ? invoice.Open.AmountCur : Math.Min(remaining, invoice.Open.AmountCur);
                if (invoice.Trans.CustExchAdjustmentUnrealized != 0m || invoice.Trans.ReportingExchAdjustmentUnrealized != 0m)
                    await new CurrencyRevaluation.CustCurrencyRevaluationService(_unitOfWork, _currentUser, _numbers)
                        .ReverseForSettlementAsync(area, invoice.Trans, invoice.Open, date, ct);
                var cash = settle - discount;
                if (settlementVoucher.Length == 0)
                    settlementVoucher = (await numbers.NextAsync("CustSettlement", area, ct)).Code;
                var invoiceRow = Settlement(area, customer.AccountNum, date, settlementVoucher, invoice.Trans.RecId,
                    invoice.Open.RecId, paymentTrans.RecId, voucher, settle, invoice.Trans.TransType, invoice.Open.DueDate);
                invoiceRow.UtilizedCashDisc = discount;
                if (discount > 0m)
                {
                    invoiceRow.CustCashDiscDate = terms.DiscountDate;
                    invoiceRow.CashDiscountLedgerDimension = terms.Discount!.CashDiscLedgerDimension;
                }
                var paymentRow = Settlement(area, customer.AccountNum, date, settlementVoucher, paymentTrans.RecId, 0,
                    invoice.Trans.RecId, invoice.Trans.Voucher, -cash, LedgerTransType.Payment);
                // The receivable clears at the accounting value the invoice itself carried, while
                // the cash and discount arrive at the payment date's rate. The difference between
                // the two is the realized exchange gain or loss on this settlement.
                // The final allocation consumes the stored remainder, including prior rounding.
                var closesInvoice = settle == invoice.Open.AmountCur;
                var invoiceAccounting = closesInvoice
                    ? invoice.Open.AmountMst
                    : invoice.Trans.AmountCur == 0m ? settle
                    : decimal.Round(settle * (invoice.Trans.AmountMst / invoice.Trans.AmountCur), 2, MidpointRounding.AwayFromZero);
                var receivedAccounting = translation.ToAccounting(cash) + translation.ToAccounting(discount);
                var exchDifference = invoiceAccounting - receivedAccounting;
                if (exchDifference != 0m)
                {
                    realizedExchange += exchDifference;
                    invoice.Trans.CustExchAdjustmentRealized += exchDifference;
                    invoiceRow.ExchAdjustment = exchDifference;
                }
                var invoiceReporting = closesInvoice
                    ? invoice.Open.ReportingCurrencyAmount
                    : invoice.Trans.AmountCur == 0m ? settle
                    : decimal.Round(settle * (invoice.Trans.ReportingCurrencyAmount / invoice.Trans.AmountCur), 2, MidpointRounding.AwayFromZero);
                invoiceRow.SettleAmountMst = invoiceAccounting;
                invoiceRow.SettleAmountReporting = invoiceReporting;
                paymentRow.SettleAmountMst = translation.ToAccounting(-cash);
                paymentRow.SettleAmountReporting = translation.ToReporting(-cash);
                Db.Set<CustSettlement>().AddRange(invoiceRow, paymentRow);
                settledAccounting += invoiceAccounting;
                settledReporting += invoiceReporting;

                invoice.Trans.SettleAmountReporting = CustSettlementRestore.ReportingSettled(invoice.Trans, invoice.Open) + invoiceReporting;
                invoice.Trans.SettleAmountCur += settle;
                invoice.Trans.SettleAmountMst += invoiceAccounting;
                invoice.Trans.LastSettleDate = date;
                invoice.Trans.LastSettleVoucher = voucher;
                invoice.Trans.LastSettleAccountNum = customer.AccountNum;
                invoice.Open.AmountCur -= settle;
                invoice.Open.AmountMst -= invoiceAccounting;
                invoice.Open.ReportingCurrencyAmount -= invoiceReporting;
                if (invoice.Open.AmountCur <= 0)
                {
                    Db.Set<CustTransOpen>().Remove(invoice.Open);
                    if (invoice.Trans.SettleAmountCur == invoice.Trans.AmountCur)
                    {
                        invoice.Trans.Closed = date;
                        invoice.Trans.Settlement = CustSettlementStatus.Settled;
                    }
                }
                paymentTrans.SettleAmountCur -= cash;
                paymentTrans.SettleAmountMst += paymentRow.SettleAmountMst;
                paymentTrans.SettleAmountReporting += paymentRow.SettleAmountReporting;
                remaining -= cash;
                settled.Add(new { invoice = invoice.Trans.Invoice, amount = settle, cashDiscount = discount });
            }
            var totalDiscount = discountsByAccount.Values.Sum();
            if (remaining > 0)
                Db.Set<CustTransOpen>().Add(new CustTransOpen
                {
                    DataAreaId = area, AccountNum = customer.AccountNum, RefRecId = paymentTrans.RecId, TransDate = date,
                    DueDate = date, AmountCur = -remaining,
                    AmountMst = translation.ToAccounting(-remaining),
                    ReportingCurrencyAmount = translation.ToReporting(-remaining)
                });
            else
            {
                paymentTrans.Closed = date;
                paymentTrans.Settlement = CustSettlementStatus.Settled;
            }

            // Payment journal (posted) and its voucher: Dr Bank / Cr Customer summary.
            Db.Set<LedgerJournalTable>().Add(new LedgerJournalTable
            {
                DataAreaId = area, JournalNum = journalNum, JournalName = journalName, Name = $"Customer payment {customer.AccountNum}",
                JournalType = LedgerJournalType.CustPayment, NumOfLines = 1, CurrencyCode = currency,
                JournalTotalCredit = input.Amount, JournalTotalDebit = input.Amount,
                OffsetAccountType = LedgerJournalACType.Bank, OffsetLedgerDimension = bank.LedgerDimension,
                Posted = NoYes.Yes, PostedDateTime = DateTime.UtcNow
            });
            var paymentLine = new LedgerJournalTrans
            {
                DataAreaId = area, JournalNum = journalNum, LineNum = 1, Voucher = voucher, TransDate = date, Company = area,
                AccountType = LedgerJournalACType.Cust, LedgerDimension = customerAccount.RecId,
                LedgerDimensionName = customer.AccountNum, AmountCurCredit = input.Amount, CurrencyCode = currency,
                OffsetAccountType = LedgerJournalACType.Bank, OffsetLedgerDimension = bank.LedgerDimension, OffsetCompany = area,
                Txt = $"Payment from {customer.AccountNum}", DocumentNum = journalNum, DocumentDate = date,
                CustTransId = paymentTrans.RecId, MarkedInvoice = input.SettleInvoiceId ?? string.Empty,
                PostingProfile = paymentTrans.PostingProfile, Prepayment = paymentTrans.Prepayment,
                PaymMode = input.PaymMode ?? string.Empty, PaymReference = input.RequestId ?? string.Empty,
                RemainAmount = remaining
            };
            Db.Set<LedgerJournalTrans>().Add(paymentLine);
            var entry = support.NewEntry(area, journalNum, voucher, date, ledger);
            Db.Add(entry);
            await unitOfWork.CompleteAsync(ct);
            Db.Add(new BankAccountTrans
            {
                DataAreaId = area, AccountId = bank.AccountId, TransDate = date, Voucher = voucher,
                Txt = $"Customer payment {customer.AccountNum}", LedgerTransType = LedgerTransType.Payment,
                CurrencyCode = currency, BankTransCurrencyCode = currency, AmountCur = input.Amount,
                AmountMst = translation.ToAccounting(input.Amount), AmountReportingCurrency = translation.ToReporting(input.Amount), BankTransAmountCur = input.Amount,
                LedgerDimension = bank.LedgerDimension, SourceTableId = FinanceTableNumbers.LedgerJournalTrans,
                SourceRecId = paymentLine.RecId, PaymentMode = input.PaymMode ?? string.Empty, PaymReference = input.RequestId ?? string.Empty
            });
            // Dr Bank for the cash, Dr each configured cash-discount account for the discount
            // taken, Cr the customer for both: the customer's balance falls by what was cleared,
            // not only by what was banked. With no discount this is the Dr Bank / Cr Customer pair
            // it has always been.
            // Bank and cash discount arrive at the payment date's rate. The customer line clears
            // the receivable at the accounting value the invoices carried, plus any unapplied cash
            // at the payment's own rate. When those two rates differ the voucher's accounting
            // amounts no longer cancel, and the remainder is the realized exchange difference.
            var bankAccounting = translation.ToAccounting(input.Amount);
            var bankReporting = translation.ToReporting(input.Amount);
            var customerAccounting = -(settledAccounting + translation.ToAccounting(remaining));
            var customerReporting = -(settledReporting + translation.ToReporting(remaining));
            Db.AddRange(
                SubledgerPostingSupport.AccountEntry(area, entry.RecId, bankAccount, LedgerPostingType.Bank,
                    input.Amount, bankAccounting, bankReporting, $"Customer payment {customer.AccountNum}", 0m, currency),
                SubledgerPostingSupport.AccountEntry(area, entry.RecId, customerAccount, LedgerPostingType.CustBalance,
                    -(input.Amount + totalDiscount), customerAccounting, customerReporting,
                    $"Customer payment {customer.AccountNum}", 0m, currency));
            var plugAccounting = bankAccounting + customerAccounting;
            var plugReporting = bankReporting + customerReporting;
            foreach (var (discountDimension, discountAmount) in discountsByAccount)
            {
                var discountAccount = await support.LoadDimensionAsync(area, discountDimension, "cash discount", ct);
                var discountAccounting = translation.ToAccounting(discountAmount);
                var discountReporting = translation.ToReporting(discountAmount);
                plugAccounting += discountAccounting;
                plugReporting += discountReporting;
                Db.Add(SubledgerPostingSupport.AccountEntry(area, entry.RecId, discountAccount,
                    LedgerPostingType.CashDiscount, discountAmount, discountAccounting, discountReporting,
                    $"Cash discount {customer.AccountNum}", 0m, currency));
            }
            // Tax share of the discount: debit the sales tax payable account and record the reversal.
            foreach (var reversal in taxReversals)
            {
                var payable = await support.ResolveTaxPayableAsync(area, reversal.Code, ct);
                var taxAccounting = translation.ToAccounting(reversal.Tax);
                var taxReporting = translation.ToReporting(reversal.Tax);
                plugAccounting += taxAccounting;
                plugReporting += taxReporting;
                Db.Add(SubledgerPostingSupport.AccountEntry(area, entry.RecId, payable, LedgerPostingType.Tax,
                    reversal.Tax, taxAccounting, taxReporting, $"Sales tax {reversal.Code} on cash discount", 0m, currency));
                Db.Set<TaxTrans>().Add(Invoice.SalesInvoiceService.TaxTransaction(area, date, voucher, reversal.Code,
                    reversal.Group, reversal.ItemGroup, currency, currency, reversal.Base, reversal.Tax,
                    translation.ToAccounting(reversal.Base), taxAccounting,
                    translation.ToReporting(reversal.Base), taxReporting, reversal.Rate, reversal.Direction));
            }
            // The plug is derived from the posted lines, not from the per-invoice differences, so
            // the voucher balances to the cent regardless of per-amount rounding. The balancing
            // entry is -plug: when the cash is worth less than the receivable it cleared, the plug
            // is negative and the entry is a debit, which is a loss. The gain case is its mirror.
            if (plugAccounting != 0m || plugReporting != 0m)
            {
                var isGain = plugAccounting > 0m;
                var gainLossAccount = await support.ResolveRealizedGainLossAsync(area, ledger.Ledger.RecId,
                    currency, isGain, ct);
                Db.Add(SubledgerPostingSupport.AccountEntry(area, entry.RecId, gainLossAccount,
                    isGain ? LedgerPostingType.ExchRateGain : LedgerPostingType.ExchRateLoss,
                    0m, -plugAccounting, -plugReporting,
                    $"Realized exchange difference {customer.AccountNum}", 0m, currency));
                paymentTrans.CustExchAdjustmentRealized = realizedExchange;
            }
            Db.Add(new SubledgerVoucherGeneralJournalEntry
            {
                DataAreaId = area, GeneralJournalEntry = entry.RecId, Voucher = voucher, VoucherDataAreaId = area, AccountingDate = date
            });

            await unitOfWork.CompleteAsync(ct);
            await unitOfWork.CommitTransactionAsync(ct);
            return new(200, new { journalNum, voucher, amount = input.Amount, unsettled = remaining, settled }, "Customer payment posted.");
        }
        catch (SubledgerPostingException ex)
        {
            return await Fail(422, ex.Message, ct);
        }
        catch
        {
            await unitOfWork.RollbackTransactionAsync(ct);
            Db.ChangeTracker.Clear();
            throw;
        }
    }

    private static CustSettlement Settlement(string area, string account, DateTime date, string settlementVoucher,
        long transRecId, long transOpen, long offsetRecId, string offsetVoucher, decimal amount, LedgerTransType type,
        DateTime? dueDate = null) => new()
    {
        DataAreaId = area, AccountNum = account, TransDate = date, SettlementVoucher = settlementVoucher, TransCompany = area,
        TransType = type, TransRecId = transRecId, TransOpen = transOpen, OffsetRecId = offsetRecId,
        OffsetAccountNum = account, OffsetCompany = area, OffsetTransVoucher = offsetVoucher,
        SettleAmountCur = amount, DueDate = dueDate is { } due && due != default ? due : date, ClosedDate = date,
        // Marks the match as in force, so CustSettlementReversalService can reverse it once.
        CanBeReversed = NoYes.Yes
    };

    private async Task<CustPaymentResult> Fail(int status, string message, CancellationToken ct)
    {
        await unitOfWork.RollbackTransactionAsync(ct);
        Db.ChangeTracker.Clear();
        return new(status, null, message);
    }
}
