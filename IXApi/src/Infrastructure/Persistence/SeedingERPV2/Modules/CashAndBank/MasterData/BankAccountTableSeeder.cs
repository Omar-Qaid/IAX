using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.AccountsPayable;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Administration.NumberSequences;
using IAX.IXApi.Modules.Finance.Inventory.InventTable;
using IAX.IXApi.Modules.Finance.Inventory.ProductCategories.Entities;
using IAX.IXApi.Modules.Finance.Foundation.Dimensions.LedgerDimension;
using IAX.IXApi.Modules.Finance.Foundation.Dimensions.AccountStructure;
using Microsoft.EntityFrameworkCore;
namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.CashAndBank;
public sealed class BankAccountTableSeeder : IDataSeeder
{
    public string Id => "ERPV2.BankAccountTableSeeder";
    public IReadOnlyCollection<string> Dependencies => ["ERPV2.DimensionAttributeValueCombinationSeeder", "ERPV2.CurrencySeeder", "ERPV2.LedgerJournalNameSeeder", "ERPV2.BankGroupSeeder"];
    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {

        var dimension = await c.RequireAsync<DimensionAttributeValueCombination>(x => x.MainAccountValue == "181001", ct);
        var group = await c.RequireAsync<BankGroup>(x => x.BankGroupId == "APV2-BG", ct);
        await c.EnsureAsync<BankAccountTable>(x => x.AccountId == "APV2-BANK", new() { AccountId = "APV2-BANK", AccountNum = "000000009001", Name = "Treasury operating account (demo)", CurrencyCode = "SAR", LedgerDimension = dimension.RecId, BankGroupId = group.BankGroupId, BankAccountStatus = BankAccountStatus.Active, VendPaymentJournalName = "APV2-PAY", ActiveFrom = new(2000, 1, 1), ActiveTo = new(2099, 12, 31) }, ct);
        await c.EnsureAsync<BankAccountTable>(x => x.AccountId == "APV2-USD", new() { AccountId = "APV2-USD", AccountNum = "000000009002", Name = "USD treasury account (demo)", CurrencyCode = "USD", LedgerDimension = dimension.RecId, BankGroupId = group.BankGroupId, BankAccountStatus = BankAccountStatus.Active, VendPaymentJournalName = "APV2-PAY", ActiveFrom = new(2000, 1, 1), ActiveTo = new(2099, 12, 31) }, ct);

        // Petty cash: a local-currency account kept for small disbursements, posted to the same bank ledger account.
        await c.EnsureAsync<BankAccountTable>(x => x.AccountId == "APV2-PETTY", new() { AccountId = "APV2-PETTY", AccountNum = "000000009003", Name = "Petty cash account (demo)", CurrencyCode = "SAR", LedgerDimension = dimension.RecId, BankGroupId = group.BankGroupId, BankAccountStatus = BankAccountStatus.Active, VendPaymentJournalName = "APV2-PAY", ActiveFrom = new(2000, 1, 1), ActiveTo = new(2099, 12, 31) }, ct);
        // A USD account held at the correspondent bank.
        var correspondent = await c.RequireAsync<BankGroup>(x => x.BankGroupId == "APV2-CORR", ct);
        await c.EnsureAsync<BankAccountTable>(x => x.AccountId == "APV2-USDC", new() { AccountId = "APV2-USDC", AccountNum = "000000009101", Name = "USD correspondent account (demo)", CurrencyCode = "USD", LedgerDimension = dimension.RecId, BankGroupId = correspondent.BankGroupId, BankAccountStatus = BankAccountStatus.Active, VendPaymentJournalName = "APV2-PAY", ActiveFrom = new(2000, 1, 1), ActiveTo = new(2099, 12, 31) }, ct);
    }
}
