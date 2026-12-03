using IAX.IXApi.Modules.Finance.AccountsPayable;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Tax;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace IAX.IXApi.Tests;

public sealed partial class InventoryCycleTests
{
    [Fact]
    public void Tax_parameters_refuse_options_the_engine_does_not_calculate()
    {
        var ok = new TaxParametersDto(NoYes.Yes, NoYes.No, TaxCalculationDateType.InvoiceDate, TaxCalcPrin.Line,
            NoYes.No, NoYes.No, NoYes.No, NoYes.No, NoYes.No, NoYes.No, NoYes.No,
            TaxObligationCompany.Destination, TaxCurConvPath.AccountingCurrency);
        Assert.True(new TaxParametersDtoValidator().Validate(ok).IsValid);
        Assert.False(new TaxParametersDtoValidator().Validate(ok with { CalculatePrinciple = TaxCalcPrin.Total }).IsValid);
        Assert.False(new TaxParametersDtoValidator().Validate(ok with { TaxCalculationDateType = TaxCalculationDateType.DeliveryDate }).IsValid);
        Assert.False(new TaxParametersDtoValidator().Validate(ok with { ConditionalTax = NoYes.Yes }).IsValid);
        Assert.False(new TaxParametersDtoValidator().Validate(ok with { TaxCurConvPath = TaxCurConvPath.ReportingCurrency }).IsValid);
    }

    [Fact]
    public async Task Check_intersection_warns_when_the_tax_groups_share_no_code()
    {
        await using var fixture = await Fixture.CreateAsync();
        var db = fixture.Db;
        db.AddRange(
            new TaxParameters { DataAreaId = "dat", Key = 0, CheckIntersection = NoYes.Yes },
            new TaxGroupData { RecId = 11, DataAreaId = "dat", TaxGroup = "G1", TaxCode = "A" },
            new TaxOnItem { RecId = 11, DataAreaId = "dat", TaxItemGroup = "I1", TaxCode = "A" },
            new TaxOnItem { RecId = 12, DataAreaId = "dat", TaxItemGroup = "I2", TaxCode = "B" });
        await db.SaveChangesAsync();

        Assert.Null(await TaxIntersectionCheck.WarningAsync(db, "dat", "G1", "I1", default));
        Assert.Contains("no sales tax code in common", await TaxIntersectionCheck.WarningAsync(db, "dat", "G1", "I2", default));
    }

    /// <summary>
    /// D365 TaxParameters.TaxLessCashDisc: 10 x 100 with a 2% cash discount and 15% tax carries
    /// 1000 x 98% x 15% = 147 sales tax instead of 150; the receivable is 1147.
    /// </summary>
    [Fact]
    public async Task Tax_after_cash_discount_reduces_the_sales_tax_base()
    {
        await using var fixture = await Fixture.CreateAsync();
        var db = fixture.Db;
        SeedLedgerAndPosting(db);
        SeedPurchaseMasterData(db);
        SeedSalesMasterData(db);
        db.AddRange(
            new CashDisc { DataAreaId = "dat", CashDiscCode = "2PCT", NumOfDays = 10, DiscPct = 2m },
            new TaxParameters { DataAreaId = "dat", Key = 0, TaxLessCashDisc = NoYes.Yes });
        await db.SaveChangesAsync();

        await StockAndSellTenAsync(db, new TestInventNumbers(), cashDisc: "2PCT");

        var tax = await db.Set<TaxTrans>().SingleAsync(x => x.TaxCode == "VAT15C");
        Assert.Equal(-147m, tax.TaxAmountCur);
        Assert.Equal(-980m, tax.TaxBaseAmountCur);
    }

    /// <summary>
    /// D365 VendParameters.CheckInvoice: by default (NoDuplicate) a vendor invoice number already
    /// posted for the vendor is refused; AcceptDuplicate lets the second invoice post.
    /// </summary>
    [Theory]
    [InlineData(ReuseVoucher.NoDuplicate, 422)]
    [InlineData(ReuseVoucher.AcceptDuplicate, 200)]
    [InlineData(ReuseVoucher.WarnDuplicate, 200)]
    public async Task Vendor_invoice_number_reuse_follows_the_check_invoice_parameter(ReuseVoucher policy, int expected)
    {
        await using var fixture = await Fixture.CreateAsync();
        var db = fixture.Db;
        var (invoices, po, line) = await ReceivedOrderForTaxAsync(db, _ => { });
        db.Add(new VendParameters { DataAreaId = "dat", CheckInvoice = policy });
        await db.SaveChangesAsync();

        Assert.Equal(200, (await invoices.PostAsync(po.RecId,
            new VendorInvoicePostDto("INV-SAME", new DateTime(2026, 10, 29), [new(line.RecId, 50)]), default)).StatusCode);
        var second = await invoices.PostAsync(po.RecId,
            new VendorInvoicePostDto("INV-SAME", new DateTime(2026, 10, 30), [new(line.RecId, 50)]), default);
        Assert.Equal(expected, second.StatusCode);
    }
}
