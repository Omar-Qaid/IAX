using IAX.IXApi.Modules.Administration.NumberSequences;
using IAX.IXApi.Modules.Finance.AccountsPayable;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;
using JournalHeader = IAX.IXApi.Modules.Finance.Entities.LedgerJournalTable;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.LedgerJournalTable;

/// <summary>
/// Reverses a posted general journal. The reversal is itself a journal: a new
/// LedgerJournalTable whose OriginalJournalNum points at the reversed journal, with mirrored
/// LedgerJournalTrans lines, posted through the same posting path. Original, reversal and any
/// later replacement entry all stay in the audit trail; nothing posted is edited or deleted.
///
/// A journal is reversed once. The reversal takes its own voucher numbers and its own accounting
/// date, which must fall in an open period — the original period is never reopened implicitly.
/// </summary>
public sealed class LedgerJournalReversalService(
    IUnitOfWork unitOfWork,
    ICurrentUserService currentUser,
    ISysNumberSequenceService numbers) : ILedgerJournalReversalService
{
    private DbContext Db => unitOfWork.Context;

    public Task<(LedgerJournalPostResultDto? Result, string? Error)> ReverseAsync(long recId, DateTime? reversalDate, CancellationToken ct) =>
        Db.Database.CreateExecutionStrategy().ExecuteAsync(() => ReverseCoreAsync(recId, reversalDate, null, ct));

    public async Task<LedgerVoucherReversalPreviewDto> PreviewVoucherReversalAsync(string voucher, DateTime transDate, CancellationToken ct)
    {
        var (journal, lines, _, error) = await FindVoucherJournalAsync(voucher, transDate, ct);
        return new LedgerVoucherReversalPreviewDto(error == null ? 1 : 0, lines, journal?.JournalNum ?? string.Empty, error);
    }

    public async Task<(LedgerJournalPostResultDto? Result, string? Error)> ReverseVoucherAsync(LedgerVoucherReversalRequest request, CancellationToken ct)
    {
        var (journal, _, accountingDate, error) = await FindVoucherJournalAsync(request.Voucher, request.TransDate, ct);
        if (error != null) return (null, error);
        var date = request.UseExistingDate ? accountingDate : (request.ReversalDate ?? DateTime.UtcNow).Date;
        var recId = journal!.RecId;
        return await Db.Database.CreateExecutionStrategy()
            .ExecuteAsync(() => ReverseCoreAsync(recId, date, request.ReasonComment, ct));
    }

    /// <summary>
    /// The general journal that posted the voucher. Subledger vouchers (invoices, settlements,
    /// inventory) are reversed in their own module, and a journal that posted several vouchers is
    /// reversed as a whole from the journal, because the reversal mirrors a complete journal.
    /// </summary>
    private async Task<(JournalHeader? Journal, int Lines, DateTime AccountingDate, string? Error)> FindVoucherJournalAsync(
        string voucher, DateTime transDate, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, 0, default, "A company must be selected.");
        voucher = (voucher ?? string.Empty).Trim();
        var day = transDate.Date;
        var entries = await Db.Set<GeneralJournalEntry>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.SubledgerVoucher == voucher
                && x.AccountingDate >= day && x.AccountingDate < day.AddDays(1))
            .Select(x => new { x.RecId, x.JournalNumber, x.AccountingDate })
            .ToListAsync(ct);
        if (entries.Count == 0) return (null, 0, default, $"Voucher '{voucher}' was not found on {day:yyyy-MM-dd}.");
        var entryIds = entries.Select(x => x.RecId).ToList();
        var lineCount = await Db.Set<GeneralJournalAccountEntry>().AsNoTracking()
            .CountAsync(x => x.DataAreaId == area && entryIds.Contains(x.GeneralJournalEntry), ct);
        var journalNums = entries.Select(x => x.JournalNumber).Distinct().ToList();
        var journal = journalNums.Count == 1
            ? await Db.Set<JournalHeader>().AsNoTracking()
                .SingleOrDefaultAsync(x => x.DataAreaId == area && x.JournalNum == journalNums[0], ct)
            : null;
        if (journal == null)
            return (null, lineCount, entries[0].AccountingDate,
                $"Voucher '{voucher}' was not posted from a general journal. Reverse it from the document that posted it.");
        var journalVouchers = await Db.Set<LedgerJournalTrans>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.JournalNum == journal.JournalNum)
            .Select(x => x.Voucher).Distinct().CountAsync(ct);
        if (journalVouchers > 1)
            return (journal, lineCount, entries[0].AccountingDate,
                $"Voucher '{voucher}' is one of {journalVouchers} vouchers of journal '{journal.JournalNum}'. Reverse the journal instead.");
        return (journal, lineCount, entries[0].AccountingDate, null);
    }

    private async Task<(LedgerJournalPostResultDto? Result, string? Error)> ReverseCoreAsync(long recId, DateTime? reversalDate, string? reasonComment, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        await unitOfWork.BeginTransactionAsync(ct);
        try
        {
            // Building the reversal saves the shared context before the posting guard runs.
            // Do not let that save commit changes that belong to another operation.
            if (Db.ChangeTracker.HasChanges())
                throw new SubledgerPostingException("Save or discard pending changes before reversing a journal.");
            var original = await Db.Set<JournalHeader>().AsNoTracking()
                .SingleOrDefaultAsync(x => x.DataAreaId == area && x.RecId == recId, ct);
            if (original == null)
            {
                await unitOfWork.RollbackTransactionAsync(ct);
                return (null, null);
            }
            // D365 "Reverse entries opposite sign": a reversal on the same side with negative amounts.
            // The posting engine derives the side from the sign, so it cannot post that; refuse by name.
            if ((await LedgerParameters.LedgerParametersService.PeekAsync(Db, area, ct))?.ReverseOppositeSignAmounts == NoYes.Yes)
                throw new SubledgerPostingException("The general ledger parameter 'Reverse entries opposite sign' is switched on, and reversal with opposite-sign amounts on the same side is not implemented.");
            var reversal = await BuildReversalAsync(area, original, (reversalDate ?? DateTime.UtcNow).Date, reasonComment, ct);
            var result = await new LedgerJournalPosting(Db, currentUser.GetCurrentUserId()).PostAsync(area, reversal, ct);
            await unitOfWork.CompleteAsync(ct); // The posted lines must exist before they can be marked.
            await EnsureReversalCancelsOriginalAsync(area, original.JournalNum, reversal.JournalNum, ct);
            await MarkCorrectionAsync(area, reversal.JournalNum, ct);
            await unitOfWork.CompleteAsync(ct);
            await unitOfWork.CommitTransactionAsync(ct);
            return (result, null);
        }
        catch (SubledgerPostingException ex)
        {
            await RollbackAndClearAsync();
            return (null, ex.Message);
        }
        catch
        {
            await RollbackAndClearAsync();
            throw;
        }
    }

    private async Task RollbackAndClearAsync()
    {
        try
        {
            await unitOfWork.RollbackTransactionAsync(CancellationToken.None);
        }
        finally
        {
            Db.ChangeTracker.Clear();
        }
    }

    private async Task EnsureReversalCancelsOriginalAsync(string area, string original, string reversal, CancellationToken ct)
    {
        var postings = await (from entry in Db.Set<GeneralJournalEntry>().AsNoTracking()
                              join line in Db.Set<GeneralJournalAccountEntry>().AsNoTracking()
                                  on entry.RecId equals line.GeneralJournalEntry
                              where entry.DataAreaId == area && line.DataAreaId == area
                                  && (entry.JournalNumber == original || entry.JournalNumber == reversal)
                              select new { entry.JournalNumber, line.LedgerDimension, line.PostingType,
                                  line.TransactionCurrencyCode, line.TransactionCurrencyAmount,
                                  line.AccountingCurrencyAmount, line.ReportingCurrencyAmount }).ToListAsync(ct);
        // Re-resolving profiles, dimensions, tax or rates on the reversal date can produce a
        // balanced voucher that does not cancel the original. Refuse and roll back that result.
        if (!postings.Any(x => x.JournalNumber == original)
            || !postings.Any(x => x.JournalNumber == reversal)
            || postings.GroupBy(x => new { x.LedgerDimension, x.PostingType, x.TransactionCurrencyCode })
                .Any(group => group.Sum(x => x.TransactionCurrencyAmount) != 0m
                    || group.Sum(x => x.AccountingCurrencyAmount) != 0m
                    || group.Sum(x => x.ReportingCurrencyAmount) != 0m))
            throw new SubledgerPostingException(
                "The reversal does not cancel the original accounts, dimensions and currency amounts. " +
                "Reversal with changed posting setup, exchange rates or tax requires historical posting support.");
    }

    /// <summary>
    /// When the company's ledger parameters mark transaction reversals as corrections, the
    /// reversal's posted lines carry IsCorrection so reports can separate them from ordinary
    /// activity. Without that parameter the reversal posts as a normal entry.
    /// </summary>
    private async Task MarkCorrectionAsync(string area, string journalNum, CancellationToken ct)
    {
        var parameters = await LedgerParameters.LedgerParametersService.PeekAsync(Db, area, ct);
        if (parameters?.TransactionReversalCorrection != NoYes.Yes) return;
        // Scoped by company explicitly: a journal number comes from a company-scoped sequence, so
        // the same number can exist in another legal entity. The reference cycle makes the same
        // point about the posted ledger - never identify an entry by its number alone.
        var entryIds = await Db.Set<GeneralJournalEntry>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.JournalNumber == journalNum).Select(x => x.RecId).ToListAsync(ct);
        var lines = await Db.Set<GeneralJournalAccountEntry>()
            .Where(x => x.DataAreaId == area && entryIds.Contains(x.GeneralJournalEntry)).ToListAsync(ct);
        foreach (var line in lines) line.IsCorrection = NoYes.Yes;
    }

    private async Task<JournalHeader> BuildReversalAsync(string area, JournalHeader original, DateTime reversalDate, string? reasonComment, CancellationToken ct)
    {
        var support = new SubledgerPostingSupport(Db);
        await support.LockAsync($"GeneralJournal:{area}:{original.JournalNum}", ct);

        if (original.Posted != NoYes.Yes)
            throw new SubledgerPostingException("Only a posted journal can be reversed; delete or correct an unposted journal instead.");
        if (original.OriginalJournalNum.Length > 0)
            throw new SubledgerPostingException($"Journal '{original.JournalNum}' is itself a reversal and cannot be reversed again.");
        if (await Db.Set<JournalHeader>().AnyAsync(x => x.DataAreaId == area
                && x.OriginalJournalNum == original.JournalNum && x.Posted == NoYes.Yes, ct))
            throw new SubledgerPostingException($"Journal '{original.JournalNum}' has already been reversed.");

        var lines = await Db.Set<LedgerJournalTrans>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.JournalNum == original.JournalNum).ToListAsync(ct);
        if (lines.Count == 0) throw new SubledgerPostingException("The posted journal has no lines to reverse.");
        // A customer or vendor can sit on the account side or on the offset side of a line. The
        // offset names its account through the combination it references, not a line field.
        var offsetIds = lines.Where(x => x.OffsetLedgerDimension != 0
                && x.OffsetAccountType is LedgerJournalACType.Cust or LedgerJournalACType.Vend)
            .Select(x => x.OffsetLedgerDimension).Distinct().ToList();
        var offsetAccounts = await Db.Set<DimensionAttributeValueCombination>().AsNoTracking()
            .Where(x => x.DataAreaId == area && offsetIds.Contains(x.RecId))
            .ToDictionaryAsync(x => x.RecId, x => x.DisplayValue.Trim(), ct);
        var offsetLines = lines.Where(x => offsetAccounts.ContainsKey(x.OffsetLedgerDimension)).ToList();

        var customerLines = lines.Where(x => x.AccountType == LedgerJournalACType.Cust).ToList();
        var offsetCustomerLines = offsetLines.Where(x => x.OffsetAccountType == LedgerJournalACType.Cust).ToList();
        foreach (var account in customerLines.Select(x => x.LedgerDimensionName)
                     .Concat(offsetCustomerLines.Select(x => offsetAccounts[x.OffsetLedgerDimension])).Distinct().Order())
            await support.LockCustomerSettlementAsync(area, account, ct);
        if (customerLines.Count > 0 || offsetCustomerLines.Count > 0)
        {
            var vouchers = customerLines.Concat(offsetCustomerLines).Select(x => x.Voucher).Distinct().ToList();
            if (await Db.Set<CustTrans>().AnyAsync(x => x.DataAreaId == area
                    && x.DocumentNum == original.JournalNum && vouchers.Contains(x.Voucher)
                    && (x.SettleAmountCur != 0m || x.SettleAmountMst != 0m), ct))
                throw new SubledgerPostingException("Reverse the customer settlement before reversing this journal.");
        }
        var vendorLines = lines.Where(x => x.AccountType == LedgerJournalACType.Vend).ToList();
        var offsetVendorLines = offsetLines.Where(x => x.OffsetAccountType == LedgerJournalACType.Vend).ToList();
        foreach (var account in vendorLines.Select(x => x.LedgerDimensionName)
                     .Concat(offsetVendorLines.Select(x => offsetAccounts[x.OffsetLedgerDimension])).Distinct().Order())
            await support.LockAsync($"VendSettleOpen:{area}:{account}".ToUpperInvariant(), ct);
        if (vendorLines.Count > 0)
        {
            var transactionIds = vendorLines.Select(x => x.VendTransId).ToList();
            if (await Db.Set<VendTrans>().AnyAsync(x => x.DataAreaId == area
                    && transactionIds.Contains(x.RecId)
                    && (x.SettleAmountCur != 0m || x.SettleAmountMst != 0m), ct))
                throw new SubledgerPostingException("Reverse the vendor settlement before reversing this journal.");
        }
        // The line records only its account-side vendor transaction, so the offset one is found by
        // the vendor, voucher and date it was posted with.
        foreach (var line in offsetVendorLines)
        {
            var account = offsetAccounts[line.OffsetLedgerDimension];
            var date = line.TransDate.Date;
            if (await Db.Set<VendTrans>().AnyAsync(x => x.DataAreaId == area && x.AccountNum == account
                    && x.Voucher == line.Voucher && x.TransDate == date
                    && (x.SettleAmountCur != 0m || x.SettleAmountMst != 0m), ct))
                throw new SubledgerPostingException("Reverse the vendor settlement before reversing this journal.");
        }
        var journalName = await Db.Set<LedgerJournalName>().AsNoTracking()
            .SingleOrDefaultAsync(x => x.DataAreaId == area && x.JournalName == original.JournalName, ct)
            ?? throw new SubledgerPostingException($"Journal name '{original.JournalName}' is not configured.");
        if (journalName.NumberSequenceTable == 0)
            throw new SubledgerPostingException($"Journal name '{journalName.JournalName}' has no voucher number sequence.");

        var header = new JournalHeader
        {
            DataAreaId = area,
            JournalNum = (await numbers.NextAsync("LedgerJournalTable", area, ct)).Code,
            JournalName = original.JournalName,
            // D365 keeps the reason comment of a reversal with it; here it extends the journal description.
            Name = Truncate(string.IsNullOrWhiteSpace(reasonComment)
                ? $"Reversal of {original.JournalNum}"
                : $"Reversal of {original.JournalNum}: {reasonComment.Trim()}", FieldLengths.Name),
            JournalType = original.JournalType,
            NumberSequenceTable = journalName.NumberSequenceTable,
            VoucherAllocatedAtPosting = journalName.VoucherAllocatedAtPosting,
            CurrencyCode = original.CurrencyCode,
            OriginalJournalNum = original.JournalNum,
            OriginalCompany = area,
            NumOfLines = lines.Count,
            Posted = NoYes.No
        };
        Db.Add(header);

        // Each original voucher reverses under its own new voucher, on the reversal date.
        var replacements = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (var voucher in lines.Select(x => x.Voucher).Distinct(StringComparer.Ordinal).OrderBy(x => x, StringComparer.Ordinal))
            replacements[voucher] = journalName.VoucherAllocatedAtPosting == NoYes.Yes
                ? voucher
                : await LedgerJournalVoucherNumberSequence.NextAsync(Db, area, journalName.NumberSequenceTable, ct);

        foreach (var line in lines.OrderBy(x => x.LineNum).ThenBy(x => x.RecId))
            Db.Add(Mirror(line, header.JournalNum, replacements[line.Voucher], reversalDate));

        await Db.SaveChangesAsync(ct); // The posting path reads the reversal journal back from the store.
        return header;
    }

    /// <summary>
    /// The mirrored line: debit and credit swap, so a line with an offset flips both sides.
    ///
    /// The payment reference travels with the mirror because a main account configured with
    /// <c>MandatoryPaymentReference</c> refuses a posted line that has none
    /// (<see cref="LedgerAccount.MainAccountPostingControls"/>). Dropping it made such a journal
    /// post but never reverse. Settlement selection, the marked invoice and the vendor invoice
    /// number are deliberately *not* carried: the reversal must not settle or re-register the
    /// document it reverses.
    /// </summary>
    private static LedgerJournalTrans Mirror(LedgerJournalTrans source, string journalNum, string voucher, DateTime date) => new()
    {
        DataAreaId = source.DataAreaId,
        Company = source.Company,
        JournalNum = journalNum,
        LineNum = source.LineNum,
        Voucher = voucher,
        TransDate = date,
        DocumentDate = date,
        DocumentNum = source.DocumentNum,
        AccountType = source.AccountType,
        LedgerDimension = source.LedgerDimension,
        LedgerDimensionName = source.LedgerDimensionName,
        PostingProfile = source.PostingProfile,
        Prepayment = source.Prepayment,
        DefaultDimension = source.DefaultDimension,
        OffsetAccountType = source.OffsetAccountType,
        OffsetLedgerDimension = source.OffsetLedgerDimension,
        OffsetDefaultDimension = source.OffsetDefaultDimension,
        OffsetCompany = source.OffsetCompany,
        CurrencyCode = source.CurrencyCode,
        ExchRate = source.ExchRate,
        AmountCurDebit = source.AmountCurCredit,
        AmountCurCredit = source.AmountCurDebit,
        Txt = source.Txt,
        OffsetTxt = source.OffsetTxt,
        PaymReference = source.PaymReference
    };

    private static string Truncate(string value, int max) =>
        value.Length <= max ? value : value[..max];
}
