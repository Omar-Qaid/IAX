using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.CycleErpExamples.AccountsReceivable;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Finance.AccountsReceivable.Invoice;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.CreditLimitManagement;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Administration.NumberSequences;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace IAX.IXApi.Tests;

public sealed partial class AccountsReceivableCycleStageTests
{
    [Fact]
    public async Task CreditLimit_policy_matrix_uses_a_service_posted_balance()
    {
        await using var database = await SqliteTestDatabase.CreateAsync();
        var db = database.Context;
        using var provider = CycleServices(db);
        using var scope = provider.CreateScope();
        var services = scope.ServiceProvider;
        await services.GetRequiredService<AccountsReceivableCycleSeeder>().PrepareAsync(new(2026, "credit-policy"));
        var invoices = services.GetRequiredService<IFreeTextInvoiceService>();
        var revenue = await db.Set<DimensionAttributeValueCombination>().SingleAsync(x => x.DataAreaId == Company && x.MainAccountValue == GeneralLedgerSeedExample.SalesRevenue);
        var draft = await invoices.CreateAsync(new() { CustomerAccount = Customer, InvoiceDate = Date, CurrencyCode = "SAR",
            Lines = [new() { Description = "Policy balance", Quantity = 1, UnitPrice = 1000, LedgerDimension = revenue.RecId, TaxGroup = "ARV2", TaxItemGroup = "APV2" }] }, default);
        Assert.True(draft.StatusCode is 200 or 201, draft.Message);
        Assert.Equal(200, (await invoices.PostAsync(draft.Invoice!.RecId, default)).StatusCode);
        Assert.Equal(1150m, await new CreditLimitCheck(db).ExposureAsync(Company, Customer, TypeOfCreditmaxCheck.Balance, Date, default));
        // Each case resets all policy switches; the receivable is always a real posted invoice.
        var cases = new[]
        {
            new CreditCase("below", 1200, false, TypeOfCreditmaxCheck.Balance, CreditCheckPoint.SalesPosting, true, true, true, false, false),
            new CreditCase("equal", 1150, false, TypeOfCreditmaxCheck.Balance, CreditCheckPoint.SalesPosting, true, true, true, false, false),
            new CreditCase("over", 1149.99m, false, TypeOfCreditmaxCheck.Balance, CreditCheckPoint.SalesPosting, true, true, true, false, true),
            new CreditCase("delivered-mode", 1149.99m, false, TypeOfCreditmaxCheck.BalanceDelivered, CreditCheckPoint.SalesPosting, true, true, true, false, true),
            new CreditCase("all-mode-equality", 1150, false, TypeOfCreditmaxCheck.BalanceAll, CreditCheckPoint.SalesPosting, true, true, true, false, false),
            new CreditCase("unlimited-zero", 0, false, TypeOfCreditmaxCheck.Balance, CreditCheckPoint.SalesPosting, true, true, true, false, false),
            new CreditCase("mandatory-zero", 0, true, TypeOfCreditmaxCheck.Balance, CreditCheckPoint.SalesPosting, true, true, true, false, true),
            new CreditCase("mandatory-zero-warning", 0, true, TypeOfCreditmaxCheck.Balance, CreditCheckPoint.SalesPosting, true, true, false, false, false, true),
            new CreditCase("none-optional", 1, false, TypeOfCreditmaxCheck.None, CreditCheckPoint.SalesPosting, true, true, true, false, false),
            new CreditCase("none-mandatory", 1, true, TypeOfCreditmaxCheck.None, CreditCheckPoint.SalesPosting, true, true, true, false, true),
            new CreditCase("sales-disabled", 1, true, TypeOfCreditmaxCheck.BalanceAll, CreditCheckPoint.SalesPosting, false, true, true, false, false),
            new CreditCase("line-disabled", 1, true, TypeOfCreditmaxCheck.BalanceAll, CreditCheckPoint.SalesLine, false, true, true, false, false),
            new CreditCase("free-invoice-disabled", 1, true, TypeOfCreditmaxCheck.Balance, CreditCheckPoint.FreeTextInvoice, true, false, true, false, false),
            new CreditCase("posting-warning", 1, true, TypeOfCreditmaxCheck.Balance, CreditCheckPoint.SalesPosting, true, true, false, false, false, true),
            new CreditCase("line-error", 1, true, TypeOfCreditmaxCheck.Balance, CreditCheckPoint.SalesLine, true, true, false, false, true),
            new CreditCase("line-warning", 1, true, TypeOfCreditmaxCheck.Balance, CreditCheckPoint.SalesLine, true, true, true, true, false, true),
            new CreditCase("raised", 2000, true, TypeOfCreditmaxCheck.Balance, CreditCheckPoint.SalesPosting, true, true, true, false, false),
            new CreditCase("lowered", 1000, true, TypeOfCreditmaxCheck.Balance, CreditCheckPoint.SalesPosting, true, true, true, false, true)
        };
        var settings = ActivatorUtilities.CreateInstance<CreditLimitService>(services);
        var postingProfile = (await db.Set<CustParameters>().SingleAsync(x => x.DataAreaId == Company)).PostingProfile;
        var count = await CountsAsync(db);
        foreach (var test in cases)
        {
            var customer = await db.Set<CustTable>().SingleAsync(x => x.DataAreaId == Company && x.AccountNum == Customer);
            customer.CreditMax = test.Limit; customer.MandatoryCreditLimit = test.Mandatory ? NoYes.Yes : NoYes.No;
            await db.SaveChangesAsync(); db.ChangeTracker.Clear();
            var input = new CreditLimitParametersDto(test.Mode, test.Sales ? NoYes.Yes : NoYes.No,
                test.Free ? NoYes.Yes : NoYes.No, test.Error ? NoYes.Yes : NoYes.No,
                test.LineWarning ? CreditLineErrorType.Warning : CreditLineErrorType.Error);
            var saved = await settings.UpdateParametersAsync(input, default);
            Assert.Null(saved.Error);
            Assert.Equal(input, saved.Result);
            db.ChangeTracker.Clear();
            Assert.Equal(input, (await settings.GetParametersAsync(default)).Result);
            Assert.Equal(postingProfile, (await db.Set<CustParameters>().SingleAsync(x => x.DataAreaId == Company)).PostingProfile);
            var result = await new CreditLimitCheck(db).CheckAsync(Company, [Customer, Customer], test.Point, Date, default);
            Assert.True(result.Refused == test.Refused, test.Name + ": " + result.Message);
            Assert.Equal(test.Warning, result.Message?.StartsWith("Warning:", StringComparison.Ordinal) == true);
            Assert.Equal(count, await CountsAsync(db));
        }
        var previous = (await settings.GetParametersAsync(default)).Result!;
        var invalidSettings = new[]
        {
            previous with { CreditMaxCheck = (TypeOfCreditmaxCheck)99 },
            previous with { CreditLineError = CreditLineErrorType.MCRReview },
            previous with { CreditLineError = (CreditLineErrorType)99 },
            previous with { CreditLimitCheckSales = (NoYes)2 },
            previous with { CreditLimitCheckFreeInvoice = (NoYes)(-1) },
            previous with { CreditError = (NoYes)2 }
        };
        foreach (var invalid in invalidSettings)
        {
            var rejected = await settings.UpdateParametersAsync(invalid, default);
            Assert.Null(rejected.Result);
            Assert.NotNull(rejected.Error);
            db.ChangeTracker.Clear();
            Assert.Equal(previous, (await settings.GetParametersAsync(default)).Result);
            Assert.Equal(count, await CountsAsync(db));
        }
    }

    private sealed record CreditCase(string Name, decimal Limit, bool Mandatory, TypeOfCreditmaxCheck Mode,
        CreditCheckPoint Point, bool Sales, bool Free, bool Error, bool LineWarning, bool Refused, bool Warning = false);

    [Theory]
    [InlineData("SAR", 1000, 1150)]
    [InlineData("USD", 1000, 4312.50)]
    public async Task CreditLimit_free_invoice_checks_actual_tax_inclusive_accounting_amount_and_rolls_back(string currency, decimal price, decimal expected)
    {
        await using var database = await SqliteTestDatabase.CreateAsync();
        var db = database.Context;
        using var provider = CycleServices(db);
        using var scope = provider.CreateScope();
        var services = scope.ServiceProvider;
        await services.GetRequiredService<AccountsReceivableCycleSeeder>().PrepareAsync(new(2026, "credit-invoice"));
        var account = currency == "USD" ? "ARV2-dat-USD" : Customer;
        var parameters = await db.Set<CustParameters>().SingleAsync(x => x.DataAreaId == Company);
        parameters.CreditMaxCheck = TypeOfCreditmaxCheck.BalanceAll;
        parameters.CreditLimitCheckFreeInvoice = NoYes.Yes;
        parameters.CreditError = NoYes.Yes;
        var customer = await db.Set<CustTable>().SingleAsync(x => x.DataAreaId == Company && x.AccountNum == account);
        customer.CreditMax = expected - 0.01m; customer.MandatoryCreditLimit = NoYes.Yes;
        await db.SaveChangesAsync();
        var invoices = services.GetRequiredService<IFreeTextInvoiceService>();
        var revenue = await db.Set<DimensionAttributeValueCombination>().SingleAsync(x => x.DataAreaId == Company && x.MainAccountValue == GeneralLedgerSeedExample.SalesRevenue);
        var draft = await invoices.CreateAsync(new() { CustomerAccount = account, InvoiceDate = Date, CurrencyCode = currency,
            Lines = [new() { Description = "Tax-inclusive limit", Quantity = 1, UnitPrice = price, LedgerDimension = revenue.RecId, TaxGroup = "ARV2", TaxItemGroup = "APV2" }] }, default);
        Assert.True(draft.StatusCode is 200 or 201, draft.Message);
        var before = await CountsAsync(db);
        var sequences = await db.Set<SysNumberSequence>().OrderBy(x => x.RecId).Select(x => x.NextRec).ToArrayAsync();
        var result = await invoices.PostAsync(draft.Invoice!.RecId, default);
        Assert.Equal(422, result.StatusCode);
        Assert.Contains("credit limit", result.Message);
        Assert.Equal(before, await CountsAsync(db));
        Assert.Equal(sequences, await db.Set<SysNumberSequence>().OrderBy(x => x.RecId).Select(x => x.NextRec).ToArrayAsync());
        Assert.Equal(NoYes.No, (await db.Set<CustInvoiceTable>().SingleAsync(x => x.RecId == draft.Invoice.RecId)).Posted);
        // Equality is permitted and retry after refusal consumes only one invoice number.
        customer = await db.Set<CustTable>().SingleAsync(x => x.DataAreaId == Company && x.AccountNum == account);
        customer.CreditMax = expected;
        await db.SaveChangesAsync();
        result = await invoices.PostAsync(draft.Invoice.RecId, default);
        Assert.True(result.StatusCode == 200, result.Message);
        Assert.Equal(expected, (await db.Set<CustTrans>().SingleAsync(x => x.AccountNum == account)).AmountMst);
        before = await CountsAsync(db);
        Assert.Equal(200, (await invoices.PostAsync(draft.Invoice.RecId, default)).StatusCode);
        Assert.Equal(before, await CountsAsync(db));
    }
}
