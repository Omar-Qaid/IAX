using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.AccountsReceivable;

/// <summary>A bank account for each example customer (D365 CustBankAccount).</summary>
public sealed class CustBankAccountSeeder : IDataSeeder
{
    public string Id => "ERPV2.AccountsReceivable.CustBankAccountSeeder";
    public IReadOnlyCollection<string> Dependencies => ["ERPV2.CustTableSeeder"];
    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        // The example customers CustTableSeeder creates (not every customer, so a rerun adds nothing).
        foreach (var suffix in new[] { "LOCAL", "USD" })
        {
            var number = $"ARV2-{c.Company}-{suffix}";
            var customer = await c.RequireAsync<CustTable>(x => x.AccountNum == number, ct);
            await c.EnsureAsync<CustBankAccount>(x => x.CustAccount == number && x.AccountId == "MAIN",
                new() { CustAccount = number, AccountId = "MAIN", Name = "Main bank account",
                    BankAccountType = BankAccountType.CheckingAccount, CurrencyCode = customer.CurrencyCode }, ct);
        }
    }
}
