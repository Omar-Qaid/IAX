using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Foundation.Dimensions.LedgerDimension;
using IAX.IXApi.Modules.Finance.GeneralLedger.LedgerJournalTable;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;
using LedgerTable = IAX.IXApi.Modules.Finance.Entities.Ledger;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.Ledger;

/// <summary>
/// The Ledger form's grid and actions. Gain and loss accounts are stored as ledger account
/// combinations, resolved through the account structure exactly as a journal line resolves its
/// account, so the posting engine reads them without any second interpretation.
/// </summary>
public sealed class LedgerSetupService(IUnitOfWork unitOfWork, ICurrentUserService currentUser) : ILedgerSetupService
{
    private DbContext Db => unitOfWork.Context;

    public async Task<(IReadOnlyList<LedgerGainLossAccountDto>? Items, string? Error)> GainLossAccountsAsync(CancellationToken ct)
    {
        var (ledger, error) = await LedgerAsync(ct);
        return ledger == null ? (null, error) : (await DescribeAsync(ledger, ct), null);
    }

    public async Task<(IReadOnlyList<LedgerGainLossAccountDto>? Items, string? Error)> SaveGainLossAccountsAsync(
        IReadOnlyList<LedgerGainLossAccountInputDto> input, CancellationToken ct)
    {
        var (ledger, error) = await LedgerAsync(ct);
        if (ledger == null) return (null, error);
        if (input.Any(x => !Enum.IsDefined(x.AccountType)))
            return (null, "The posting type must be realized or unrealized gain or loss.");
        if (input.GroupBy(x => x.AccountType).Any(x => x.Count() > 1))
            return (null, "Each posting type can have one main account.");

        var area = ledger.DataAreaId;
        var existing = await Db.Set<LedgerGainLossAccount>()
            .Where(x => x.DataAreaId == area && x.Ledger == ledger.RecId).ToListAsync(ct);
        var defaulting = new LedgerJournalDimensionDefaulting(Db);
        foreach (var row in input)
        {
            var current = existing.FirstOrDefault(x => x.AccountType == row.AccountType);
            var accountId = (row.MainAccountId ?? string.Empty).Trim();
            if (accountId.Length == 0)
            {
                if (current != null) Db.Remove(current);
                continue;
            }
            var account = await Db.Set<MainAccount>().AsNoTracking().FirstOrDefaultAsync(x =>
                x.DataAreaId == area && x.MainAccountId == accountId && x.LedgerChartOfAccounts == ledger.ChartOfAccounts, ct);
            if (account == null)
                return (null, $"Main account '{accountId}' is not in the ledger's chart of accounts.");
            DimensionAttributeValueCombination combination;
            try
            {
                combination = await defaulting.ApplyAsync(area, new DimensionAttributeValueCombination
                {
                    DataAreaId = area, MainAccount = account.RecId, MainAccountValue = account.MainAccountId
                }, ct);
            }
            catch (LedgerDimensionException ex)
            {
                Db.ChangeTracker.Clear();
                return (null, ex.Message);
            }
            if (current == null)
                Db.Add(new LedgerGainLossAccount
                {
                    DataAreaId = area, Ledger = ledger.RecId, AccountType = row.AccountType,
                    LedgerDimension = combination.RecId
                });
            else
                current.LedgerDimension = combination.RecId;
        }
        await unitOfWork.CompleteAsync(ct);
        return (await DescribeAsync(ledger, ct), null);
    }

    public async Task<(LedgerPeriodRecalculationDto? Result, string? Error)> RecalculatePeriodsAsync(CancellationToken ct)
    {
        var (ledger, error) = await LedgerAsync(ct);
        if (ledger == null) return (null, error);
        if (ledger.FiscalCalendar == 0) return (null, "Select a fiscal calendar on the ledger first.");
        var area = ledger.DataAreaId;

        var years = await Db.Set<FiscalCalendarYear>().AsNoTracking()
            .Where(x => x.FiscalCalendar == ledger.FiscalCalendar).Select(x => x.RecId).ToListAsync(ct);
        var periods = await Db.Set<FiscalCalendarPeriod>().AsNoTracking()
            .Where(x => years.Contains(x.FiscalCalendarYear)).Select(x => x.RecId).ToListAsync(ct);
        var knownYears = await Db.Set<LedgerFiscalCalendarYear>().AsNoTracking()
            .Where(x => x.Ledger == ledger.RecId).Select(x => x.FiscalCalendarYear).ToListAsync(ct);
        var knownPeriods = await Db.Set<LedgerFiscalCalendarPeriod>().AsNoTracking()
            .Where(x => x.Ledger == ledger.RecId).Select(x => x.FiscalCalendarPeriod).ToListAsync(ct);

        var newYears = years.Except(knownYears).ToList();
        var newPeriods = periods.Except(knownPeriods).ToList();
        foreach (var year in newYears)
            Db.Add(new LedgerFiscalCalendarYear
            {
                DataAreaId = area, Ledger = ledger.RecId, FiscalCalendarYear = year, Status = FiscalPeriodStatus.Open
            });
        foreach (var period in newPeriods)
            Db.Add(new LedgerFiscalCalendarPeriod
            {
                DataAreaId = area, Ledger = ledger.RecId, FiscalCalendarPeriod = period, Status = FiscalPeriodStatus.Open
            });
        await unitOfWork.CompleteAsync(ct);
        return (new LedgerPeriodRecalculationDto(newPeriods.Count, newYears.Count), null);
    }

    private async Task<(LedgerTable? Ledger, string? Error)> LedgerAsync(CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var ledger = await Db.Set<LedgerTable>().AsNoTracking().FirstOrDefaultAsync(x => x.DataAreaId == area, ct);
        return ledger == null ? (null, "A ledger is required for the selected company.") : (ledger, null);
    }

    private async Task<IReadOnlyList<LedgerGainLossAccountDto>> DescribeAsync(LedgerTable ledger, CancellationToken ct)
    {
        var rows = await (from row in Db.Set<LedgerGainLossAccount>().AsNoTracking()
                          join combination in Db.Set<DimensionAttributeValueCombination>().AsNoTracking()
                              on row.LedgerDimension equals combination.RecId
                          join account in Db.Set<MainAccount>().AsNoTracking()
                              on combination.MainAccount equals account.RecId into accounts
                          from account in accounts.DefaultIfEmpty()
                          where row.DataAreaId == ledger.DataAreaId && row.Ledger == ledger.RecId
                          select new LedgerGainLossAccountDto(row.AccountType,
                              account != null ? account.MainAccountId : combination.MainAccountValue,
                              account != null ? account.Name : string.Empty, row.LedgerDimension))
            .ToListAsync(ct);
        // The grid always shows the four posting types, in D365's order.
        return Enum.GetValues<CurrencyGainLossAccountType>()
            .Select(type => rows.FirstOrDefault(x => x.AccountType == type)
                ?? new LedgerGainLossAccountDto(type, string.Empty, string.Empty, 0))
            .ToList();
    }
}
