using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.AccountsReceivable;

/// <summary>A bank account for each example customer (D365 CustBankAccount).</summary>
public sealed class CustBankAccountSeeder : IDataSeeder
{
    public string Id => "ERPV2.AccountsReceivable.CustBankAccountSeeder";
    public IReadOnlyCollection<string> Dependencies => ["ERPV2.CustTableSeeder"];
    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        var customers = await c.Rows<CustTable>().Select(x => new { x.AccountNum, x.CurrencyCode }).ToListAsync(ct);
        foreach (var customer in customers)
            await c.EnsureAsync<CustBankAccount>(x => x.CustAccount == customer.AccountNum && x.AccountId == "MAIN",
                new() { CustAccount = customer.AccountNum, AccountId = "MAIN", Name = "Main bank account",
                    BankAccountType = BankAccountType.CheckingAccount, CurrencyCode = customer.CurrencyCode }, ct);
    }
}
