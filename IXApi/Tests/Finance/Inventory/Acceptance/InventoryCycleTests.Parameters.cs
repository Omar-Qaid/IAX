using IAX.IXApi.Modules.Finance.AccountsPayable;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Finance.Common;
using Xunit;

namespace IAX.IXApi.Tests;

public sealed partial class InventoryCycleTests
{
    /// <summary>
    /// D365 AR/AP parameter MandatoryTaxGroup: an invoice line without a sales tax group is refused
    /// when the parameter is Yes, and posts untaxed (as before) when it is No.
    /// </summary>
    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Mandatory_sales_tax_group_parameter_refuses_an_untaxed_invoice_line(bool customer)
    {
        await using var fixture = await Fixture.CreateAsync();
        var db = fixture.Db;
        if (customer) db.Add(new CustParameters { DataAreaId = "dat", MandatoryTaxGroup = NoYes.No });
        else db.Add(new VendParameters { DataAreaId = "dat", MandatoryTaxGroup = NoYes.No });
        await db.SaveChangesAsync();
        var support = new SubledgerPostingSupport(db);

        await support.RequireTaxGroupAsync("dat", customer, "", "Line 1", default);

        if (customer) db.Set<CustParameters>().Local.Single().MandatoryTaxGroup = NoYes.Yes;
        else db.Set<VendParameters>().Local.Single().MandatoryTaxGroup = NoYes.Yes;
        await db.SaveChangesAsync();
        var refused = await Assert.ThrowsAsync<SubledgerPostingException>(() => support.RequireTaxGroupAsync("dat", customer, " ", "Line 1", default));
        Assert.Contains(customer ? "Accounts receivable" : "Accounts payable", refused.Message);
        await support.RequireTaxGroupAsync("dat", customer, "VAT", "Line 1", default);
        // Another company's parameter does not apply.
        await support.RequireTaxGroupAsync("other", customer, "", "Line 1", default);
    }
}
