using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;
using JournalHeader = IAX.IXApi.Modules.Finance.Entities.LedgerJournalTable;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.JournalEntry;

/// <summary>
/// Voucher transactions over posted accounting. Posted general ledger is scoped by its ledger,
/// so the selected company is resolved to its ledger rather than filtered on the posted tables.
/// Amounts are the signed posted amounts; IsCredit is not applied a second time.
/// </summary>
public sealed class LedgerTransVoucherService(IUnitOfWork unitOfWork, ICurrentUserService currentUser)
    : ILedgerTransVoucherService
{
    private DbContext Db => unitOfWork.Context;

    public Task<(IReadOnlyList<LedgerTransVoucherRow>? Rows, string? Error)> GetAsync(
        string? voucher, DateTime? fromDate, DateTime? toDate, CancellationToken ct) =>
        GetAsync(voucher, null, fromDate, toDate, ct);

    public async Task<(IReadOnlyList<LedgerTransVoucherRow>? Rows, string? Error)> GetAsync(
        string? voucher, string? mainAccount, DateTime? fromDate, DateTime? toDate, CancellationToken ct,
        string? journalNumber = null)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var start = fromDate?.Date;
        // The whole accounting day belongs to the range, including imported timestamps.
        var end = toDate?.Date.AddTicks(TimeSpan.TicksPerDay - 1);
        if (start != null && end != null && end < start)
            return (null, "The end date cannot precede the start date.");

        var ledgers = await Db.Set<Entities.Ledger>().AsNoTracking()
            .Where(x => x.DataAreaId == area).Take(2).ToListAsync(ct);
        if (ledgers.Count == 0) return (null, "A ledger is required for the selected company.");
        if (ledgers.Count > 1) return (null, "Exactly one ledger is required for the selected company.");
        var ledger = ledgers[0];
        var trimmedVoucher = voucher?.Trim();
        var trimmedAccount = mainAccount?.Trim();
        var trimmedJournal = journalNumber?.Trim();

        var rows = await (from line in Db.Set<GeneralJournalAccountEntry>().AsNoTracking()
                          join entry in Db.Set<GeneralJournalEntry>().AsNoTracking()
                              on line.GeneralJournalEntry equals entry.RecId
                          join account in Db.Set<MainAccount>().AsNoTracking()
                              on line.MainAccount equals account.RecId into accounts
                          from account in accounts.DefaultIfEmpty()
                          join period in Db.Set<FiscalCalendarPeriod>().AsNoTracking()
                              on entry.FiscalCalendarPeriod equals period.RecId into periods
                          from period in periods.DefaultIfEmpty()
                          where entry.Ledger == ledger.RecId
                              && (string.IsNullOrEmpty(trimmedVoucher) || entry.SubledgerVoucher == trimmedVoucher)
                              && (string.IsNullOrEmpty(trimmedJournal) || entry.JournalNumber == trimmedJournal)
                              && (string.IsNullOrEmpty(trimmedAccount)
                                  || (account != null && account.MainAccountId == trimmedAccount))
                              && (start == null || entry.AccountingDate >= start)
                              && (end == null || entry.AccountingDate <= end)
                          orderby entry.AccountingDate, entry.SubledgerVoucher, line.RecId
                          select new
                          {
                              line.RecId,
                              entry.JournalNumber,
                              entry.SubledgerVoucher,
                              entry.AccountingDate,
                              entry.FiscalCalendarYear,
                              line.LedgerAccount,
                              AccountName = account == null ? string.Empty : account.Name,
                              line.Text,
                              line.TransactionCurrencyCode,
                              line.TransactionCurrencyAmount,
                              line.AccountingCurrencyAmount,
                              line.PostingType,
                              MainAccountId = account == null ? string.Empty : account.MainAccountId,
                              entry.DocumentNumber,
                              entry.DocumentDate,
                              entry.PostingLayer,
                              PeriodType = period == null ? (FiscalPeriodType?)null : period.Type,
                              entry.JournalCategory,
                              line.IsCredit,
                              line.IsCorrection,
                              line.Quantity,
                              line.ReportingCurrencyAmount,
                              entry.AcknowledgementDate,
                              line.AllocationLevel
                          }).ToListAsync(ct);

        var closedYears = await ClosedFiscalYearsAsync(ledger.RecId,
            rows.Select(x => x.FiscalCalendarYear).Distinct().ToList(), ct);

        var reversed = await ReversedJournalsAsync(area,
            rows.Select(x => x.JournalNumber).Where(x => x.Length > 0).Distinct().ToList(), ct);

        return (rows.Select(x => new LedgerTransVoucherRow(
            x.RecId, x.JournalNumber, x.SubledgerVoucher, x.AccountingDate,
            closedYears.Contains(x.FiscalCalendarYear), x.LedgerAccount, x.AccountName, x.Text,
            x.TransactionCurrencyCode, x.TransactionCurrencyAmount, x.AccountingCurrencyAmount,
            x.PostingType.ToString(), x.MainAccountId, x.DocumentNumber,
            OptionalDate(x.DocumentDate), x.PostingLayer.ToString(),
            x.PeriodType?.ToString() ?? string.Empty, x.JournalCategory.ToString(),
            x.IsCredit == NoYes.Yes, x.IsCorrection == NoYes.Yes, x.Quantity,
            x.ReportingCurrencyAmount, OptionalDate(x.AcknowledgementDate), x.AllocationLevel,
            reversed.Contains(x.JournalNumber))).ToList(), null);
    }

    public async Task<(IReadOnlyList<ReversedTracingRow>? Rows, string? Error)> GetReversedTracingAsync(
        string voucher, DateTime? transDate, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        if (string.IsNullOrWhiteSpace(voucher)) return (null, "A voucher is required.");
        var trimmed = voucher.Trim();
        var day = transDate?.Date;

        var journalNumbers = await Db.Set<GeneralJournalEntry>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.SubledgerVoucher == trimmed
                && (day == null || (x.AccountingDate >= day && x.AccountingDate < day.Value.AddDays(1))))
            .Select(x => x.JournalNumber).Distinct().ToListAsync(ct);
        if (journalNumbers.Count == 0) return ([], null);

        // A reversal names the journal it reversed; tracing shows both sides of each reversal.
        var journals = await Db.Set<JournalHeader>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.Posted == NoYes.Yes
                && (journalNumbers.Contains(x.JournalNum) || journalNumbers.Contains(x.OriginalJournalNum)))
            .Select(x => new { x.JournalNum, x.OriginalJournalNum }).ToListAsync(ct);
        var originals = journals.Select(x => x.OriginalJournalNum.Length > 0 ? x.OriginalJournalNum : x.JournalNum)
            .ToHashSet();
        var reversals = await Db.Set<JournalHeader>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.Posted == NoYes.Yes && originals.Contains(x.OriginalJournalNum))
            .Select(x => x.JournalNum).ToListAsync(ct);
        if (reversals.Count == 0) return ([], null);
        var traced = originals.Concat(reversals).ToHashSet();
        var reversalSet = reversals.ToHashSet();

        var lines = await (from line in Db.Set<GeneralJournalAccountEntry>().AsNoTracking()
                           join entry in Db.Set<GeneralJournalEntry>().AsNoTracking()
                               on line.GeneralJournalEntry equals entry.RecId
                           join account in Db.Set<MainAccount>().AsNoTracking()
                               on line.MainAccount equals account.RecId into accounts
                           from account in accounts.DefaultIfEmpty()
                           where entry.DataAreaId == area && traced.Contains(entry.JournalNumber)
                           orderby entry.AccountingDate, entry.JournalNumber, line.RecId
                           select new
                           {
                               line.RecId,
                               entry.JournalNumber,
                               entry.SubledgerVoucher,
                               entry.AccountingDate,
                               line.LedgerAccount,
                               AccountName = account == null ? string.Empty : account.Name,
                               line.Text,
                               line.TransactionCurrencyCode,
                               line.TransactionCurrencyAmount,
                               line.AccountingCurrencyAmount
                           }).ToListAsync(ct);

        return (lines.Select(x => new ReversedTracingRow(
            x.RecId, "Ledger", x.JournalNumber, x.SubledgerVoucher, x.AccountingDate, x.LedgerAccount,
            x.AccountName, x.Text, x.TransactionCurrencyCode, x.TransactionCurrencyAmount,
            x.AccountingCurrencyAmount, nameof(GeneralJournalAccountEntry),
            reversalSet.Contains(x.JournalNumber))).ToList(), null);
    }

    /// <summary>
    /// Journals that took part in a reversal: a posted journal that a later journal reversed, and
    /// the reversing journal itself (LedgerJournalTable.OriginalJournalNum links the two).
    /// </summary>
    private async Task<HashSet<string>> ReversedJournalsAsync(string area, List<string> journalNumbers, CancellationToken ct)
    {
        if (journalNumbers.Count == 0) return [];
        var links = await Db.Set<JournalHeader>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.Posted == NoYes.Yes && x.OriginalJournalNum != string.Empty
                && (journalNumbers.Contains(x.JournalNum) || journalNumbers.Contains(x.OriginalJournalNum)))
            .Select(x => new { x.JournalNum, x.OriginalJournalNum }).ToListAsync(ct);
        return links.SelectMany(x => new[] { x.JournalNum, x.OriginalJournalNum }).ToHashSet();
    }

    private static DateTime? OptionalDate(DateTime value) => value == default ? null : value;

    /// <summary>A fiscal year reads as closed once the ledger holds no period of it still open.</summary>
    private async Task<HashSet<long>> ClosedFiscalYearsAsync(long ledger, List<long> years, CancellationToken ct)
    {
        if (years.Count == 0) return [];
        var periods = await (from ledgerPeriod in Db.Set<LedgerFiscalCalendarPeriod>().AsNoTracking()
                             join period in Db.Set<FiscalCalendarPeriod>().AsNoTracking()
                                 on ledgerPeriod.FiscalCalendarPeriod equals period.RecId
                             where ledgerPeriod.Ledger == ledger && years.Contains(period.FiscalCalendarYear)
                             select new { period.FiscalCalendarYear, ledgerPeriod.Status }).ToListAsync(ct);
        return periods.GroupBy(x => x.FiscalCalendarYear)
            .Where(group => group.All(x => x.Status is FiscalPeriodStatus.Closed or FiscalPeriodStatus.YearClosed))
            .Select(group => group.Key).ToHashSet();
    }
}
