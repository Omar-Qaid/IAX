using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Administration.NumberSequences;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.CurrencyRevaluation;

/// <summary>
/// D365 general ledger foreign currency revaluation. Each main account marked Foreign currency
/// revaluation is restated per ledger account and transaction currency: its transaction-currency
/// balance at the Date of rate (the account's exchange rate type, else the ledger's) against its
/// current accounting balance, earlier revaluations included, so earlier runs are not reversed.
/// Balance sheet accounts take the balance from the fiscal year start, profit and loss accounts the
/// From date..To date range. The difference posts on the To date against the unrealized gain or loss
/// account of the currency (Currency revaluation accounts, else the ledger's).
/// </summary>
public sealed class LedgerExchAdjService(IUnitOfWork work, ICurrentUserService user, ISysNumberSequenceService numbers)
    : ILedgerExchAdjService
{
    private const string Text = "Foreign currency revaluation";

    public async Task<IReadOnlyList<LedgerExchAdjRow>> ListAsync(CancellationToken ct)
    {
        var area = Area();
        var rows = await work.Context.Set<LedgerExchAdj>().AsNoTracking().Where(x => x.DataAreaId == area)
            .OrderByDescending(x => x.ProcessDateTime).ThenByDescending(x => x.RecId).ToListAsync(ct);
        return rows.Select(Row).ToList();
    }

    public async Task<IReadOnlyList<LedgerExchAdjLine>> PreviewAsync(LedgerExchAdjRequest request, CancellationToken ct)
    {
        var area = Area();
        var ledger = await work.Context.Set<Entities.Ledger>().AsNoTracking().SingleOrDefaultAsync(x => x.DataAreaId == area, ct)
            ?? throw new SubledgerPostingException("A ledger is required for the selected company.");
        return (await CalculateAsync(area, ledger, request, ct)).Select(x => x.Line).ToList();
    }

    public Task<LedgerExchAdjRow?> PostAsync(LedgerExchAdjRequest request, CancellationToken ct) =>
        InTransactionAsync(async () =>
        {
            var area = Area();
            var db = work.Context;
            var support = new SubledgerPostingSupport(db);
            var date = request.ToDate.ToDateTime(TimeOnly.MinValue);
            var context = await support.LoadLedgerContextAsync(area, date, LedgerPostingModule.Ledger, user.GetCurrentUserId(), ct);
            var lines = await CalculateAsync(area, context.Ledger, request, ct);
            if (lines.Count == 0) return null;
            var voucher = (await numbers.NextAsync("Voucher", area, ct)).Code;
            var entry = await PostEntryAsync(area, voucher, date, context, ct);
            foreach (var line in lines)
            {
                var account = await support.LoadDimensionAsync(area, line.Line.LedgerDimension, "revalued account", ct);
                var isGain = line.Line.Adjustment != 0m ? line.Line.Adjustment > 0m : line.Line.ReportingAdjustment > 0m;
                var gainLoss = await support.ResolveUnrealizedGainLossAsync(area, context.Ledger.RecId, line.Line.CurrencyCode, isGain, ct);
                db.AddRange(
                    SubledgerPostingSupport.AccountEntry(area, entry.RecId, account, LedgerPostingType.LedgerJournal,
                        0m, line.Line.Adjustment, line.Line.ReportingAdjustment, Text, 0m, line.Line.CurrencyCode),
                    // The gain or loss is an accounting-currency amount: it must not be revalued again.
                    SubledgerPostingSupport.AccountEntry(area, entry.RecId, gainLoss,
                        isGain ? LedgerPostingType.ExchRateGain : LedgerPostingType.ExchRateLoss,
                        -line.Line.Adjustment, -line.Line.Adjustment, -line.Line.ReportingAdjustment, Text, 0m,
                        context.Ledger.AccountingCurrency));
            }
            var run = new LedgerExchAdj
            {
                DataAreaId = area, ProcessDateTime = DateTime.Now, FromDate = request.FromDate.ToDateTime(TimeOnly.MinValue),
                ToDate = date, DateOfRate = request.DateOfRate.ToDateTime(TimeOnly.MinValue), MainAccounts = request.MainAccounts,
                Currencies = string.Join(", ", Currencies(request)), PostingLayer = CurrentToOperationsPostingLayer.Current,
                ExcludeReportingCurrency = request.ExcludeReportingCurrency ? NoYes.Yes : NoYes.No, Voucher = voucher
            };
            db.Add(run);
            await work.CompleteAsync(ct);
            return Row(run);
        });

    public Task<LedgerExchAdjRow> ReverseAsync(long recId, DateOnly? postingDate, CancellationToken ct) =>
        InTransactionAsync(async () =>
        {
            var area = Area();
            var db = work.Context;
            var run = await db.Set<LedgerExchAdj>().SingleOrDefaultAsync(x => x.DataAreaId == area && x.RecId == recId, ct)
                ?? throw new SubledgerPostingException("The foreign currency revaluation was not found.");
            if (run.Reversed == NoYes.Yes) throw new SubledgerPostingException("The revaluation is already reversed.");
            var date = postingDate?.ToDateTime(TimeOnly.MinValue) ?? run.ToDate;
            if (date < run.ToDate) throw new SubledgerPostingException("A reversal cannot be dated before the revaluation.");
            var support = new SubledgerPostingSupport(db);
            var context = await support.LoadLedgerContextAsync(area, date, LedgerPostingModule.Ledger, user.GetCurrentUserId(), ct);
            var posted = await (
                from entry in db.Set<GeneralJournalEntry>().AsNoTracking()
                join line in db.Set<GeneralJournalAccountEntry>().AsNoTracking() on entry.RecId equals line.GeneralJournalEntry
                where entry.DataAreaId == area && entry.SubledgerVoucher == run.Voucher && entry.AccountingDate == run.ToDate
                    && line.Text == Text
                select line).ToListAsync(ct);
            if (posted.Count == 0) throw new SubledgerPostingException("The revaluation voucher could not be found.");
            var voucher = (await numbers.NextAsync("Voucher", area, ct)).Code;
            var reversal = await PostEntryAsync(area, voucher, date, context, ct);
            foreach (var line in posted)
            {
                var dimension = await support.LoadDimensionAsync(area, line.LedgerDimension, "revaluation", ct);
                db.Add(SubledgerPostingSupport.AccountEntry(area, reversal.RecId, dimension, line.PostingType,
                    -line.TransactionCurrencyAmount, -line.AccountingCurrencyAmount, -line.ReportingCurrencyAmount,
                    $"Reverse {Text.ToLowerInvariant()}", 0m, line.TransactionCurrencyCode));
            }
            run.Reversed = NoYes.Yes;
            run.ReversalVoucher = voucher;
            await work.CompleteAsync(ct);
            return Row(run);
        });

    public async Task<LedgerExchAdjRow> UpdateAsync(long recId, LedgerExchAdjUpdate update, CancellationToken ct)
    {
        var area = Area();
        var run = await work.Context.Set<LedgerExchAdj>().SingleOrDefaultAsync(x => x.DataAreaId == area && x.RecId == recId, ct)
            ?? throw new SubledgerPostingException("The foreign currency revaluation was not found.");
        run.Reviewed = update.Reviewed ? NoYes.Yes : NoYes.No;
        run.Notes = update.Notes?.Trim() ?? string.Empty;
        await work.CompleteAsync(ct);
        return Row(run);
    }

    private sealed record Calculated(LedgerExchAdjLine Line);

    private async Task<List<Calculated>> CalculateAsync(string area, Entities.Ledger ledger, LedgerExchAdjRequest request,
        CancellationToken ct)
    {
        if (request.FromDate == default || request.ToDate == default || request.DateOfRate == default || request.FromDate > request.ToDate)
            throw new SubledgerPostingException("Enter a From date on or before the To date, and a Date of rate.");
        var db = work.Context;
        var toDate = request.ToDate.ToDateTime(TimeOnly.MinValue);
        var fromDate = request.FromDate.ToDateTime(TimeOnly.MinValue);
        var yearStart = await db.Set<FiscalCalendarYear>().AsNoTracking()
            .Where(x => x.FiscalCalendar == ledger.FiscalCalendar && x.StartDate <= toDate && x.EndDate >= toDate)
            .Select(x => (DateTime?)x.StartDate).FirstOrDefaultAsync(ct)
            ?? throw new SubledgerPostingException($"No fiscal year of the ledger calendar contains {toDate:d}.");
        var accounting = ledger.AccountingCurrency.Trim().ToUpperInvariant();
        var currencies = Currencies(request);

        var accounts = await db.Set<MainAccount>().AsNoTracking()
            .Where(x => x.LedgerChartOfAccounts == ledger.ChartOfAccounts && x.ExchangeAdjusted == NoYes.Yes)
            .ToListAsync(ct);
        accounts = accounts.Where(x => request.MainAccounts switch
        {
            LedgerExchAdjMainAccounts.BalanceSheet => IsBalanceSheet(x.Type),
            LedgerExchAdjMainAccounts.ProfitAndLoss => !IsBalanceSheet(x.Type),
            _ => true
        }).ToList();
        if (accounts.Count == 0) return [];
        var byId = accounts.ToDictionary(x => x.RecId);
        var ids = byId.Keys.ToList();

        var balances = await (
            from entry in db.Set<GeneralJournalEntry>().AsNoTracking()
            join line in db.Set<GeneralJournalAccountEntry>().AsNoTracking() on entry.RecId equals line.GeneralJournalEntry
            where entry.DataAreaId == area && entry.Ledger == ledger.RecId
                && entry.PostingLayer == CurrentToOperationsPostingLayer.Current
                && entry.AccountingDate >= yearStart && entry.AccountingDate <= toDate
                && ids.Contains(line.MainAccount) && line.TransactionCurrencyCode != "" && line.TransactionCurrencyCode != accounting
            select new
            {
                line.LedgerDimension, line.LedgerAccount, line.MainAccount, line.TransactionCurrencyCode, entry.AccountingDate,
                line.TransactionCurrencyAmount, line.AccountingCurrencyAmount, line.ReportingCurrencyAmount
            }).ToListAsync(ct);

        var translations = new Dictionary<(string, long), SubledgerCurrencyTranslation>();
        var rateDate = request.DateOfRate.ToDateTime(TimeOnly.MinValue);
        var reportingDiffers = !string.IsNullOrWhiteSpace(ledger.ReportingCurrency)
            && ledger.ReportingCurrency.Trim().ToUpperInvariant() != accounting;
        var result = new List<Calculated>();
        foreach (var group in balances
            .Where(x => IsBalanceSheet(byId[x.MainAccount].Type) || x.AccountingDate >= fromDate)
            .GroupBy(x => (x.LedgerDimension, x.MainAccount, Currency: x.TransactionCurrencyCode.ToUpperInvariant()))
            .Where(x => currencies.Count == 0 || currencies.Contains(x.Key.Currency))
            .OrderBy(x => byId[x.Key.MainAccount].MainAccountId).ThenBy(x => x.Key.Currency))
        {
            var account = byId[group.Key.MainAccount];
            var key = (group.Key.Currency, account.ExchangeAdjustmentRateType);
            if (!translations.TryGetValue(key, out var translation))
                translations[key] = translation = await SubledgerCurrencyTranslation.LoadAsync(db, area, ledger,
                    group.Key.Currency, rateDate, ct, account.ExchangeAdjustmentRateType);
            var transactionBalance = group.Sum(x => x.TransactionCurrencyAmount);
            var accountingBalance = group.Sum(x => x.AccountingCurrencyAmount);
            var revalued = translation.ToAccounting(transactionBalance);
            var adjustment = revalued - accountingBalance;
            // Without a separate reporting currency, reporting follows accounting exactly.
            var reportingAdjustment = !reportingDiffers ? adjustment
                : request.ExcludeReportingCurrency ? 0m
                : translation.ToReporting(transactionBalance) - group.Sum(x => x.ReportingCurrencyAmount);
            if (adjustment == 0m && reportingAdjustment == 0m) continue;
            var isGain = adjustment != 0m ? adjustment > 0m : reportingAdjustment > 0m;
            var gainLoss = await new SubledgerPostingSupport(db)
                .ResolveUnrealizedGainLossAsync(area, ledger.RecId, group.Key.Currency, isGain, ct);
            result.Add(new Calculated(new LedgerExchAdjLine(group.Key.LedgerDimension, group.First().LedgerAccount,
                account.MainAccountId, account.Name, group.Key.Currency, transactionBalance, accountingBalance, revalued,
                adjustment, reportingAdjustment,
                gainLoss.DisplayValue.Length == 0 ? gainLoss.MainAccountValue : gainLoss.DisplayValue)));
        }
        return result;
    }

    private async Task<GeneralJournalEntry> PostEntryAsync(string area, string voucher, DateTime date,
        SubledgerLedgerContext context, CancellationToken ct)
    {
        var db = work.Context;
        var entry = new SubledgerPostingSupport(db).NewEntry(area, voucher, voucher, date, context);
        db.Add(entry);
        await work.CompleteAsync(ct);
        db.Add(new SubledgerVoucherGeneralJournalEntry
        {
            DataAreaId = area, GeneralJournalEntry = entry.RecId, Voucher = voucher, VoucherDataAreaId = area, AccountingDate = date
        });
        return entry;
    }

    private Task<T> InTransactionAsync<T>(Func<Task<T>> action) =>
        work.Context.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            await work.BeginTransactionAsync();
            try
            {
                var result = await action();
                await work.CommitTransactionAsync();
                return result;
            }
            catch
            {
                await work.RollbackTransactionAsync();
                work.Context.ChangeTracker.Clear();
                throw;
            }
        });

    private static bool IsBalanceSheet(MainAccountType type) =>
        type is MainAccountType.Asset or MainAccountType.Liability or MainAccountType.Equity;

    private static List<string> Currencies(LedgerExchAdjRequest request) =>
        (request.Currencies ?? []).Select(x => x.Trim().ToUpperInvariant()).Where(x => x.Length > 0).Distinct().Order().ToList();

    private string Area()
    {
        var area = user.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) throw new SubledgerPostingException("A company must be selected.");
        return area;
    }

    private static LedgerExchAdjRow Row(LedgerExchAdj x) => new(x.RecId, x.ProcessDateTime, x.DataAreaId, x.FromDate,
        x.ToDate, x.DateOfRate, x.MainAccounts, x.Currencies, x.Voucher, x.Reversed == NoYes.Yes, x.ReversalVoucher,
        x.Reviewed == NoYes.Yes, x.Notes);
}
