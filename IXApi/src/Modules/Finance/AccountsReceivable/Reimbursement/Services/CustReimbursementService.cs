using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Administration.NumberSequences;
using IAX.IXApi.Modules.Finance.AccountsReceivable.Settlement;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.GeneralLedger.LedgerJournalTable;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;
using Journal = IAX.IXApi.Modules.Finance.Entities.LedgerJournalTable;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable.Reimbursement;

/// <summary>
/// D365 customer reimbursement: a customer's credit balance is transferred to the vendor account
/// linked on the customer (CustTable.VendAccount), as a customer debit and a vendor credit. The vendor
/// then holds an open payable that Accounts payable pays like any other; no bank moves here.
/// <para>
/// Rules: the customer must have a linked vendor (a one-time vendor is not created); prepayments and
/// credits in a currency other than the accounting currency are left out; a customer with open debits
/// is skipped unless "Include customers with outstanding debit transactions" is Yes, in which case the
/// full credits are reimbursed (as D365 documents); totals below CustParameters.MinRefund are skipped.
/// "Summarize customer" posts one line per customer, otherwise one line per credit transaction.
/// Each customer is its own voucher and transaction, so one failure does not undo the others.
/// </para>
/// </summary>
public sealed class CustReimbursementService(
    IUnitOfWork unitOfWork,
    ICurrentUserService currentUser,
    ICompanyExecutionContext company,
    ISysNumberSequenceService numbers) : ICustReimbursementService
{
    private DbContext Db => unitOfWork.Context;

    public async Task<(CustReimbursementResultDto? Result, string? Error)> RunAsync(CustReimbursementRequestDto input, CancellationToken ct)
    {
        var area = company.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var validation = new CustReimbursementRequestDtoValidator().Validate(input);
        if (!validation.IsValid) return (null, string.Join(" ", validation.Errors.Select(x => x.ErrorMessage)));
        var date = (input.TransDate ?? DateTime.UtcNow).Date;
        var journalName = input.JournalName.Trim();
        var sequence = await (from name in Db.Set<LedgerJournalName>().AsNoTracking()
                              join number in Db.Set<IAX.IXApi.Modules.Administration.NumberSequences.SysNumberSequence>().AsNoTracking()
                                  on name.NumberSequenceTable equals number.RecId
                              where name.DataAreaId == area && name.JournalName == journalName && name.JournalType == LedgerJournalType.Daily
                              select number.NumberSequence).FirstOrDefaultAsync(ct);
        if (string.IsNullOrWhiteSpace(sequence))
            return (null, $"Journal name '{journalName}' must be a daily journal with a voucher number sequence.");

        var minRefund = await Db.Set<CustParameters>().AsNoTracking().Where(x => x.DataAreaId == area)
            .OrderBy(x => x.Key).Select(x => x.MinRefund).FirstOrDefaultAsync(ct);
        var customers = await Db.Set<CustTable>().AsNoTracking()
            .Where(x => x.DataAreaId == area
                && (string.IsNullOrWhiteSpace(input.CustAccount) || x.AccountNum == input.CustAccount!.Trim())
                && (string.IsNullOrWhiteSpace(input.CustGroup) || x.CustGroupId == input.CustGroup!.Trim()))
            .OrderBy(x => x.AccountNum).ToListAsync(ct);
        var results = new List<CustReimbursementLineDto>();
        foreach (var customer in customers)
            results.Add(await ReimburseAsync(area, customer, input, journalName, sequence, minRefund, date, ct));
        var reimbursed = results.Where(x => x.SkippedReason == null).ToList();
        // A customer with nothing to reimburse is not reported, unless it was asked for by account.
        var shown = string.IsNullOrWhiteSpace(input.CustAccount)
            ? results.Where(x => x.SkippedReason != NothingToReimburse).ToList() : results;
        return (new CustReimbursementResultDto(shown, reimbursed.Sum(x => x.Amount)), null);
    }

    private const string NothingToReimburse = "The customer has no open credit balance.";

    private async Task<CustReimbursementLineDto> ReimburseAsync(string area, CustTable customer, CustReimbursementRequestDto input,
        string journalName, string sequence, decimal minRefund, DateTime date, CancellationToken ct)
    {
        CustReimbursementLineDto Skip(string reason) => new(customer.AccountNum, customer.VendAccount, 0m, null, null, reason);
        var requestId = $"{input.RequestId.Trim()}:{customer.AccountNum}";
        if (requestId.Length > FieldLengths.PaymReference) requestId = requestId[..FieldLengths.PaymReference];
        var support = new SubledgerPostingSupport(Db);
        await unitOfWork.BeginTransactionAsync(ct);
        try
        {
            await support.LockAsync($"CustReimbursement:{area}:{requestId}", ct);
            // The same request run again returns what it already posted.
            var prior = await Db.Set<LedgerJournalTrans>().AsNoTracking().Where(x => x.DataAreaId == area
                && x.AccountType == LedgerJournalACType.Cust && x.PaymReference == requestId).ToListAsync(ct);
            if (prior.Count > 0)
            {
                await unitOfWork.CommitTransactionAsync(ct);
                return new(customer.AccountNum, customer.VendAccount, prior.Sum(x => x.AmountCurDebit), prior[0].JournalNum, prior[0].Voucher, null);
            }
            await support.LockCustomerSettlementAsync(area, customer.AccountNum, ct);
            if (customer.Blocked == CustVendorBlocked.All)
                return await SkipAsync(Skip("The customer is blocked."));
            var ledger = await support.LoadLedgerContextAsync(area, date, LedgerPostingModule.Customer, currentUser.GetCurrentUserId(), ct);
            var currency = ledger.Ledger.AccountingCurrency;
            var open = await (from o in Db.Set<CustTransOpen>()
                              join t in Db.Set<CustTrans>() on o.RefRecId equals t.RecId
                              where o.DataAreaId == area && t.DataAreaId == area && o.AccountNum == customer.AccountNum
                              select new { Open = o, Trans = t }).ToListAsync(ct);
            var credits = open.Where(x => x.Open.AmountCur < 0m && x.Trans.Prepayment == NoYes.No
                && x.Trans.CurrencyCode == currency && x.Trans.TransDate.Date <= date
                && x.Trans.CustExchAdjustmentUnrealized == 0m && x.Trans.ReportingExchAdjustmentUnrealized == 0m).ToList();
            if (credits.Count == 0) return await SkipAsync(Skip(NothingToReimburse));
            if (!input.IncludeCustomersWithDebit && open.Any(x => x.Open.AmountCur > 0m))
                return await SkipAsync(Skip("The customer has open debit transactions; settle them or include customers with outstanding debits."));
            var total = -credits.Sum(x => x.Open.AmountCur);
            if (total < minRefund) return await SkipAsync(Skip($"The credit balance {total} is below the minimum reimbursement {minRefund}."));
            if (string.IsNullOrWhiteSpace(customer.VendAccount))
                return await SkipAsync(Skip("No vendor account is linked to the customer (a one-time vendor is not created)."));
            var vendor = await Db.Set<VendTable>().AsNoTracking()
                .FirstOrDefaultAsync(x => x.DataAreaId == area && x.AccountNum == customer.VendAccount, ct);
            if (vendor == null) return await SkipAsync(Skip($"Vendor account '{customer.VendAccount}' does not exist."));
            if (vendor.Blocked == CustVendBlocked.All) return await SkipAsync(Skip($"Vendor '{vendor.AccountNum}' is blocked."));

            // One voucher: customer debit(s) and vendor credit(s).
            var journalNum = (await numbers.NextAsync("LedgerJournalTable", area, ct)).Code;
            var voucher = (await numbers.NextAsync(sequence, area, ct)).Code;
            var parts = input.SummarizeCustomer ? [total] : credits.Select(x => -x.Open.AmountCur).ToList();
            var header = new Journal
            {
                DataAreaId = area, JournalNum = journalNum, JournalName = journalName, Name = $"Reimbursement {customer.AccountNum}",
                JournalType = LedgerJournalType.Daily, CurrencyCode = currency, NumOfLines = parts.Count * 2
            };
            Db.Add(header);
            var lineNum = 0;
            foreach (var amount in parts)
            {
                Db.Add(new LedgerJournalTrans
                {
                    DataAreaId = area, Company = area, JournalNum = journalNum, Voucher = voucher, LineNum = ++lineNum,
                    TransDate = date, CurrencyCode = currency, AccountType = LedgerJournalACType.Cust,
                    LedgerDimensionName = customer.AccountNum, AmountCurDebit = amount, PaymReference = requestId,
                    Txt = $"Reimbursement to vendor {vendor.AccountNum}"
                });
                Db.Add(new LedgerJournalTrans
                {
                    DataAreaId = area, Company = area, JournalNum = journalNum, Voucher = voucher, LineNum = ++lineNum,
                    TransDate = date, CurrencyCode = currency, AccountType = LedgerJournalACType.Vend,
                    LedgerDimensionName = vendor.AccountNum, AmountCurCredit = amount,
                    Txt = $"Reimbursement of customer {customer.AccountNum}"
                });
            }
            await unitOfWork.CompleteAsync(ct);
            await new LedgerJournalPosting(Db, currentUser.GetCurrentUserId()).PostAsync(area, header, ct);
            await unitOfWork.CompleteAsync(ct);

            // Settle every reimbursed credit against the new customer debit(s).
            var debits = await (from t in Db.Set<CustTrans>()
                                join o in Db.Set<CustTransOpen>() on t.RecId equals o.RefRecId
                                where t.DataAreaId == area && t.AccountNum == customer.AccountNum && t.DocumentNum == journalNum
                                select new { Trans = t, Open = o }).ToListAsync(ct);
            if (debits.Sum(x => x.Open.AmountCur) != total)
                throw new SubledgerPostingException("The reimbursement voucher did not create the expected customer debit.");
            var settlementVoucher = (await numbers.NextAsync("CustSettlement", area, ct)).Code;
            var queue = new Queue<(CustTrans Trans, CustTransOpen Open, decimal Left)>(debits.Select(x => (x.Trans, x.Open, x.Open.AmountCur)));
            foreach (var credit in credits)
            {
                var creditLeft = -credit.Open.AmountCur;
                while (creditLeft > 0m)
                {
                    var debit = queue.Dequeue();
                    var amount = Math.Min(creditLeft, debit.Left);
                    var debitApplied = CustSettleOpenTransactionsService.ApplyToTransaction(Db, debit.Trans, debit.Open, amount, date, settlementVoucher, customer.AccountNum);
                    var creditApplied = CustSettleOpenTransactionsService.ApplyToTransaction(Db, credit.Trans, credit.Open, -amount, date, settlementVoucher, customer.AccountNum);
                    Db.AddRange(
                        CustSettleOpenTransactionsService.Settlement(area, customer.AccountNum, date, settlementVoucher, debit.Trans.RecId,
                            debit.Open.RecId, credit.Trans.RecId, credit.Trans.Voucher, debitApplied, debit.Trans.TransType),
                        CustSettleOpenTransactionsService.Settlement(area, customer.AccountNum, date, settlementVoucher, credit.Trans.RecId,
                            credit.Open.RecId, debit.Trans.RecId, debit.Trans.Voucher, creditApplied, credit.Trans.TransType));
                    creditLeft -= amount;
                    if (debit.Left - amount > 0m) queue = new Queue<(CustTrans, CustTransOpen, decimal)>(new[] { (debit.Trans, debit.Open, debit.Left - amount) }.Concat(queue));
                }
            }
            await unitOfWork.CompleteAsync(ct);
            await unitOfWork.CommitTransactionAsync(ct);
            return new(customer.AccountNum, vendor.AccountNum, total, journalNum, voucher, null);
        }
        catch (SubledgerPostingException ex)
        {
            await unitOfWork.RollbackTransactionAsync(CancellationToken.None);
            Db.ChangeTracker.Clear();
            return Skip(ex.Message);
        }
        catch
        {
            await unitOfWork.RollbackTransactionAsync(CancellationToken.None);
            Db.ChangeTracker.Clear();
            throw;
        }
    }

    private async Task<CustReimbursementLineDto> SkipAsync(CustReimbursementLineDto line)
    {
        await unitOfWork.RollbackTransactionAsync(CancellationToken.None);
        Db.ChangeTracker.Clear();
        return line;
    }
}
