using System.Text.Json;
using IAX.IXApi.Infrastructure.Persistence;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.CycleErpExamples.AccountsReceivable;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Finance.AccountsReceivable.Confirm;
using IAX.IXApi.Modules.Finance.AccountsReceivable.Invoice;
using IAX.IXApi.Modules.Finance.AccountsReceivable.PackingSlip;
using IAX.IXApi.Modules.Finance.AccountsReceivable.Payment;
using IAX.IXApi.Modules.Finance.AccountsReceivable.SalesOrder.Interfaces;
using IAX.IXApi.Modules.Finance.AccountsReceivable.Settlement;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.CreditLimitManagement;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Inventory;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace IAX.IXApi.Tests;

public sealed partial class AccountsReceivableCycleStageTests
{
    [Fact]
    public async Task CreditLimit_complete_documented_cycle_SQLite()
    {
        await using var database = await SqliteTestDatabase.CreateAsync();
        await RunCreditLimitExampleAsync(database.Context, "SQLite");
    }

    [SqlServerFact]
    public async Task CreditLimit_complete_documented_cycle_SQLServer()
    {
        await using var database = SqlServerTestDatabase.Create("IXApi_CreditLimit_");
        await using var db = new ApplicationDbContext(database.Options);
        await db.Database.EnsureCreatedAsync();
        await RunCreditLimitExampleAsync(db, "SQLServer");
    }

    private static async Task RunCreditLimitExampleAsync(ApplicationDbContext db, string providerName)
    {
        using var provider = CycleServices(db);
        using var scope = provider.CreateScope();
        var services = scope.ServiceProvider;
        await services.GetRequiredService<AccountsReceivableCycleSeeder>().PrepareAsync(new(2026, "credit-limit-example"));
        await BuyStockAsync(services, db, 300m);
        var parameters = await db.Set<CustParameters>().SingleAsync(x => x.DataAreaId == Company);
        parameters.CreditMaxCheck = TypeOfCreditmaxCheck.BalanceAll;
        parameters.CreditLimitCheckSales = NoYes.Yes;
        parameters.CreditLimitCheckFreeInvoice = NoYes.Yes;
        parameters.CreditError = NoYes.Yes;
        parameters.CreditLineError = CreditLineErrorType.Error;
        var customer = await db.Set<CustTable>().SingleAsync(x => x.AccountNum == Customer && x.DataAreaId == Company);
        customer.CreditMax = 10000m;
        customer.MandatoryCreditLimit = NoYes.Yes;
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();
        var stages = new List<object>();
        var check = new CreditLimitCheck(db);
        async Task Snapshot(string stage, decimal balance, decimal delivered, decimal all, params string[] affected)
        {
            db.ChangeTracker.Clear();
            Assert.Equal(balance, await check.ExposureAsync(Company, Customer, TypeOfCreditmaxCheck.Balance, Date, default));
            Assert.Equal(delivered, await check.ExposureAsync(Company, Customer, TypeOfCreditmaxCheck.BalanceDelivered, Date, default));
            Assert.Equal(all, await check.ExposureAsync(Company, Customer, TypeOfCreditmaxCheck.BalanceAll, Date, default));
            stages.Add(new { stage, company = Company, customer = Customer, balance, deliveredExposure = delivered,
                allExposure = all, limit = 10000m, available = 10000m - all, affectedTables = affected,
                invoices = await db.Set<CustInvoiceJour>().Where(x => x.DataAreaId == Company && x.InvoiceAccount == Customer)
                    .Select(x => new { x.RecId, x.InvoiceId, x.InvoiceAmount }).ToArrayAsync() });
        }
        async Task<long> Header(string key)
        {
            var result = await services.GetRequiredService<ISalesOrderQuickCreateService>().CreateAsync(new()
            {
                CustomerAccount = Customer, CurrencyCode = "SAR", SalesName = key,
                InventSiteId = "APV2-SITE", InventLocationId = "APV2-WH", RequestedShipDate = Date, RequestedReceiptDate = Date
            }, default);
            Assert.Null(result.Error);
            return result.Order!.RecId;
        }
        async Task<long?> Line(long order, decimal qty, bool allowed)
        {
            var result = await services.GetRequiredService<ISalesOrderLineService>().AddAsync(order, new()
            {
                ItemNumber = Item, Quantity = qty, UnitPrice = 100m, UsePriceAgreement = false, Unit = "EA", PriceUnit = 1m,
                InventSiteId = "APV2-SITE", InventLocationId = "APV2-WH", DeliveryDate = Date, TaxGroup = "ARV2", TaxItemGroup = "APV2"
            }, default);
            Assert.True((result.Status == SalesLineWriteStatus.Success) == allowed, result.Error);
            if (!allowed) { Assert.Contains("credit limit", result.Error); return null; }
            var id = await db.Set<SalesTable>().Where(x => x.RecId == order).Select(x => x.SalesId).SingleAsync();
            return (await db.Set<SalesLine>().SingleAsync(x => x.SalesId == id && x.DataAreaId == Company)).RecId;
        }
        async Task Confirm(long order, string key)
        {
            var result = await services.GetRequiredService<ISalesOrderConfirmationService>().PostAsync(order, new(Date, true, key), default);
            Assert.True(result.StatusCode == 200, result.Message);
        }
        async Task Deliver(long order, long line, decimal qty, string key)
        {
            var inventId = await db.Set<SalesLine>().Where(x => x.RecId == line).Select(x => x.InventTransId).SingleAsync();
            var reserve = services.GetRequiredService<IInventoryReservationService>();
            Assert.Null((await reserve.ReserveAsync(inventId, qty, false, default)).Error);
            Assert.Null((await reserve.SetPickedAsync(inventId, qty, default)).Error);
            var result = await services.GetRequiredService<IPackingSlipJournalService>().PostAsync(order,
                new(Date, "all", true, key, [new(line.ToString(System.Globalization.CultureInfo.InvariantCulture), qty)]), default);
            Assert.True(result.StatusCode == 200, result.Message);
        }
        async Task Invoice(long order, long line, decimal qty, string key)
        {
            var result = await services.GetRequiredService<ISalesInvoiceService>().PostAsync(order, new(Date, key, [new(line, qty)]), default);
            Assert.True(result.StatusCode == 200, result.Message);
        }
        async Task Pay(decimal amount, string key)
        {
            var result = await services.GetRequiredService<ICustPaymentService>().PostAsync(
                new(Customer, Bank, amount, Date, RequestId: key, SettleAutomatically: false), default);
            Assert.True(result.StatusCode == 200, result.Message);
        }
        async Task Settle()
        {
            var ids = await db.Set<CustTransOpen>().Where(x => x.DataAreaId == Company && x.AccountNum == Customer).Select(x => x.RefRecId).ToArrayAsync();
            var result = await services.GetRequiredService<ICustSettleOpenTransactionsService>().SettleAsync(new(Customer, Date, ids), default);
            Assert.True(result.StatusCode == 200, result.Message);
        }
        await Snapshot("01-setup", 0, 0, 0, "CustParameters", "CustTable");
        var first = await Header("CL-01"); var firstLine = (await Line(first, 40, true))!.Value;
        await Confirm(first, "CL-01-C"); await Deliver(first, firstLine, 40, "CL-01-D"); await Invoice(first, firstLine, 40, "CL-01-I");
        await Snapshot("02-first-invoice", 4600, 4600, 4600, "CustInvoiceJour", "CustInvoiceTrans", "CustTrans", "CustTransOpen", "TaxTrans", "GeneralJournalEntry", "GeneralJournalAccountEntry");
        var second = await Header("CL-02"); var secondLine = (await Line(second, 30, true))!.Value;
        await Confirm(second, "CL-02-C");
        await Snapshot("03-second-order", 4600, 4600, 8050, "SalesTable", "SalesLine", "CustConfirmJour", "CustConfirmTrans");
        var third = await Header("CL-03");
        var before = await CountsAsync(db); var beforeLines = await db.Set<SalesLine>().CountAsync();
        await Line(third, 20, false);
        Assert.Equal(before, await CountsAsync(db)); Assert.Equal(beforeLines, await db.Set<SalesLine>().CountAsync());
        await Snapshot("04-refused-10350", 4600, 4600, 8050);
        await Deliver(second, secondLine, 15, "CL-02-D");
        await Snapshot("05-partial-delivery", 4600, 6325, 8050, "CustPackingSlipJour", "CustPackingSlipTrans", "SalesLine", "InventTrans", "InventSum");
        await Invoice(second, secondLine, 15, "CL-02-I");
        await Snapshot("06-partial-invoice", 6325, 6325, 8050, "CustInvoiceJour", "CustTransOpen", "SalesLine");
        await Pay(3000, "CL-PAY-01");
        await Snapshot("07-unallocated-payment", 3325, 3325, 5050, "CustTrans", "CustTransOpen", "BankAccountTrans", "GeneralJournalEntry");
        await Settle();
        await Snapshot("08-settlement-no-double-deduction", 3325, 3325, 5050, "CustSettlement", "CustTransOpen");
        var thirdLine = (await Line(third, 20, true))!.Value;
        await Confirm(third, "CL-03-C");
        await Snapshot("09-third-order-accepted", 3325, 3325, 7350, "SalesLine", "CustConfirmJour");
        var cancel = await services.GetRequiredService<ISalesOrderCancellationService>().CancelAsync(second, default);
        Assert.True(cancel.Status == SalesOrderCancelStatus.Cancelled, cancel.Message);
        await Snapshot("10-cancel-remainder", 3325, 3325, 5625, "SalesTable", "SalesLine", "InventTrans");
        await Deliver(third, thirdLine, 20, "CL-03-D"); await Invoice(third, thirdLine, 20, "CL-03-I");
        await Snapshot("11-final-invoice", 5625, 5625, 5625, "CustInvoiceJour", "CustTransOpen", "TaxTrans");
        await Pay(5625, "CL-PAY-02"); await Settle();
        await Snapshot("12-fully-collected", 0, 0, 0, "BankAccountTrans", "CustSettlement", "CustTransOpen");
        Assert.Empty(await db.Set<CustTransOpen>().Where(x => x.AccountNum == Customer && x.DataAreaId == Company).ToArrayAsync());
        Assert.Equal(-7500m, await LedgerAsync(db, GeneralLedgerSeedExample.SalesRevenue));
        Assert.Equal(-1125m, await LedgerAsync(db, GeneralLedgerSeedExample.PayableSalesTax));
        Assert.Equal(8625m, await LedgerAsync(db, GeneralLedgerSeedExample.Bank));
        Assert.Equal(0m, await LedgerAsync(db, GeneralLedgerSeedExample.CustomerControl));
        Assert.All((await db.Set<GeneralJournalAccountEntry>().ToArrayAsync()).GroupBy(x => x.GeneralJournalEntry), x => Assert.Equal(0m, x.Sum(y => y.AccountingCurrencyAmount)));
        before = await CountsAsync(db);
        await Invoice(third, thirdLine, 20, "CL-03-I"); await Pay(5625, "CL-PAY-02");
        Assert.Equal(before, await CountsAsync(db));
        var output = Environment.GetEnvironmentVariable("IXAPI_CREDIT_LIMIT_REPORT") ?? Path.Combine(AppContext.BaseDirectory, "credit-limit-example.json");
        Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(output))!);
        await File.WriteAllTextAsync(output, JsonSerializer.Serialize(new { provider = providerName, status = "Passed", stages }, new JsonSerializerOptions { WriteIndented = true }));
    }
}
