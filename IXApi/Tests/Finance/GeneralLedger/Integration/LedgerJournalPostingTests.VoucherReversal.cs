using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.GeneralLedger.LedgerJournalTable;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace IAX.IXApi.Tests;

/// <summary>D365 Voucher transactions &gt; Reverse transactions.</summary>
public sealed partial class LedgerJournalPostingTests
{
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Voucher_reversal_reverses_the_general_journal_that_posted_it(bool useExistingDate)
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        await using var db = await NewContextAsync(connection);
        Seed(db);
        db.AddRange(Line(1, "V1", bank: true, debit: 100m), Line(2, "V1", bank: false, credit: 100m));
        await db.SaveChangesAsync();
        await ConfigureVoucherSequenceAsync(db);
        await new LedgerJournalPosting(db).PostAsync("dat", await db.Set<LedgerJournalTable>().SingleAsync(), default);
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();
        var posted = await db.Set<GeneralJournalEntry>().AsNoTracking().SingleAsync();
        var service = NewReversalService(db);

        var preview = await service.PreviewVoucherReversalAsync(posted.SubledgerVoucher, posted.AccountingDate, default);
        Assert.Null(preview.Error);
        Assert.Equal(1, preview.Vouchers);
        Assert.Equal(2, preview.Lines);
        Assert.Equal("J1", preview.JournalNum);

        var (result, error) = await service.ReverseVoucherAsync(new LedgerVoucherReversalRequest
        {
            Voucher = posted.SubledgerVoucher,
            TransDate = posted.AccountingDate,
            UseExistingDate = useExistingDate,
            ReversalDate = new DateTime(2026, 1, 31),
            ReasonComment = "Wrong account",
        }, default);

        Assert.Null(error);
        Assert.NotNull(result);
        var reversal = await db.Set<LedgerJournalTable>().AsNoTracking().SingleAsync(x => x.OriginalJournalNum == "J1");
        Assert.Equal("Reversal of J1: Wrong account", reversal.Name);
        var reversalEntry = await db.Set<GeneralJournalEntry>().AsNoTracking().SingleAsync(x => x.JournalNumber == reversal.JournalNum);
        Assert.Equal(useExistingDate ? posted.AccountingDate.Date : new DateTime(2026, 1, 31), reversalEntry.AccountingDate.Date);

        var again = await service.PreviewVoucherReversalAsync(posted.SubledgerVoucher, posted.AccountingDate, default);
        Assert.Null(again.Error); // The preview only checks where the voucher came from; posting refuses a second reversal.
        var (twice, twiceError) = await service.ReverseVoucherAsync(new LedgerVoucherReversalRequest
        {
            Voucher = posted.SubledgerVoucher, TransDate = posted.AccountingDate, ReversalDate = new DateTime(2026, 1, 31)
        }, default);
        Assert.Null(twice);
        Assert.Contains("already been reversed", twiceError);
    }

    [Fact]
    public async Task Voucher_reversal_refuses_vouchers_that_no_general_journal_posted()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        await using var db = await NewContextAsync(connection);
        Seed(db);
        db.Add(new GeneralJournalEntry
        {
            RecId = 50, DataAreaId = "dat", SubledgerVoucher = "INV-1", JournalNumber = "SUB-1",
            AccountingDate = new DateTime(2026, 1, 20)
        });
        await db.SaveChangesAsync();

        var preview = await NewReversalService(db).PreviewVoucherReversalAsync("INV-1", new DateTime(2026, 1, 20), default);
        Assert.Equal(0, preview.Vouchers);
        Assert.Contains("not posted from a general journal", preview.Error);
        var (_, missing) = await NewReversalService(db).ReverseVoucherAsync(
            new LedgerVoucherReversalRequest { Voucher = "NONE", TransDate = new DateTime(2026, 1, 20) }, default);
        Assert.Contains("was not found", missing);
    }
}
