using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.CycleErpExamples.AccountsPayable;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Administration.NumberSequences;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.GeneralLedger.CurrencyRevaluation;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace IAX.IXApi.Tests;

/// <summary>
/// D365 general ledger foreign currency revaluation: a bank balance of 100 USD booked at 3.75 (375 SAR) and
/// revalued at 3.80 posts an unrealized gain of 5, a rerun posts nothing because the earlier revaluation is
/// part of the balance, and reversing the run takes the gain back out.
/// </summary>
[Collection(SeedingCollection.Name)]
public sealed class LedgerExchAdjTests
{
    private const string Company = TestIdentity.DefaultCompany;
    private static readonly DateTime BookedOn = new(2026, 4, 15);
    private static readonly DateOnly RateDate = new(2026, 5, 20); // the seeded 3.80 USD rate starts here

    [Fact]
    public async Task Foreign_currency_balance_is_revalued_incrementally_and_reverses()
    {
        await using var database = await SqliteTestDatabase.CreateAsync();
        var db = database.Context;
        var actor = new TestIdentity("ledger-revaluation-test");
        using var provider = new ServiceCollection().AddSingleton<ApplicationDbContext>(db)
            .AddSingleton<ICompanyExecutionContext>(actor).AddSingleton<ICurrentUserService>(actor)
            .AddAccountsPayableTransactionExamples().BuildServiceProvider();
        using var scope = provider.CreateScope();
        var services = scope.ServiceProvider;
        await services.GetRequiredService<AccountsPayableCycleSeeder>().PrepareAsync(new(2026, "ledger-revaluation-test"));
        db.ChangeTracker.Clear();
        var ledger = await db.Set<Ledger>().SingleAsync(x => x.DataAreaId == Company);
        var bank = await Dimension(db, GeneralLedgerSeedExample.Bank);
        var offset = await Dimension(db, GeneralLedgerSeedExample.MaintenanceExpense);
        foreach (var (type, code) in new[] { (CurrencyGainLossAccountType.UnrealizedGain, GeneralLedgerSeedExample.RealizedExchangeGain),
                     (CurrencyGainLossAccountType.UnrealizedLoss, GeneralLedgerSeedExample.RealizedExchangeLoss) })
            db.Add(new LedgerGainLossAccount { DataAreaId = Company, Ledger = ledger.RecId, AccountType = type,
                LedgerDimension = (await Dimension(db, code)).RecId });
        (await db.Set<MainAccount>().SingleAsync(x => x.RecId == bank.MainAccount)).ExchangeAdjusted = NoYes.Yes;
        var entry = new GeneralJournalEntry { DataAreaId = Company, Ledger = ledger.RecId, JournalNumber = "FX-1",
            SubledgerVoucher = "FX-1", AccountingDate = BookedOn, PostingLayer = CurrentToOperationsPostingLayer.Current };
        db.Add(entry);
        await db.SaveChangesAsync();
        db.AddRange(
            new GeneralJournalAccountEntry { DataAreaId = Company, GeneralJournalEntry = entry.RecId, LedgerDimension = bank.RecId,
                MainAccount = bank.MainAccount, TransactionCurrencyCode = "USD", TransactionCurrencyAmount = 100m,
                AccountingCurrencyAmount = 375m, ReportingCurrencyAmount = 375m },
            new GeneralJournalAccountEntry { DataAreaId = Company, GeneralJournalEntry = entry.RecId, LedgerDimension = offset.RecId,
                MainAccount = offset.MainAccount, TransactionCurrencyCode = "USD", TransactionCurrencyAmount = -100m,
                AccountingCurrencyAmount = -375m, ReportingCurrencyAmount = -375m });
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();

        var service = new LedgerExchAdjService(services.GetRequiredService<IUnitOfWork>(), actor,
            services.GetRequiredService<ISysNumberSequenceService>());
        var request = new LedgerExchAdjRequest(new DateOnly(2026, 5, 1), RateDate, RateDate);
        var line = Assert.Single(await service.PreviewAsync(request, default));
        Assert.Equal((100m, 375m, 380m, 5m), (line.TransactionBalance, line.AccountingBalance, line.RevaluedAmount, line.Adjustment));

        var run = await service.PostAsync(request, default);
        Assert.NotNull(run);
        Assert.Equal(5m, await LedgerBalances.OfMainAccountAsync(db, Company, GeneralLedgerSeedExample.Bank) - 375m);
        Assert.Equal(-5m, await LedgerBalances.OfMainAccountAsync(db, Company, GeneralLedgerSeedExample.RealizedExchangeGain));
        await LedgerBalances.AssertEveryVoucherBalancesAsync(db, Company);

        db.ChangeTracker.Clear();
        Assert.Empty(await service.PreviewAsync(request, default));
        Assert.Null(await service.PostAsync(request, default));

        db.ChangeTracker.Clear();
        var reversed = await service.ReverseAsync(run!.RecId, null, default);
        Assert.True(reversed.Reversed);
        Assert.Equal(0m, await LedgerBalances.OfMainAccountAsync(db, Company, GeneralLedgerSeedExample.RealizedExchangeGain));
        Assert.Single(await service.ListAsync(default));
        await LedgerBalances.AssertEveryVoucherBalancesAsync(db, Company);
    }

    private static Task<DimensionAttributeValueCombination> Dimension(ApplicationDbContext db, string mainAccount) =>
        db.Set<DimensionAttributeValueCombination>().AsNoTracking()
            .FirstAsync(x => x.DataAreaId == Company && x.MainAccountValue == mainAccount);
}
