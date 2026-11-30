using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.GeneralLedger;
using IAX.IXApi.Modules.Administration.NumberSequences;
using IAX.IXApi.Modules.Finance.AccountsPayable;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Foundation.Dimensions.AccountStructure;
using IAX.IXApi.Modules.Finance.Foundation.Dimensions.LedgerDimension;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.AccountsPayable;

/// <summary>
/// Setup for the D365 invoice register and invoice approval journals: the Arrival and Offset accounts (their own
/// account structure, since an activated structure cannot be widened), the two journal names (journal types
/// PurchaseLedger and Approval), and the Arrival/Offset accounts on the APV2 vendor posting profile line. An
/// operator's own Arrival or Offset choice on that line is kept; only empty fields are filled.
/// </summary>
public sealed class VendInvoiceRegisterSeeder : IDataSeeder
{
    public const string RegisterJournalName = "APV2-IREG";
    public const string ApprovalJournalName = "APV2-IAPP";

    public string Id => "ERPV2.VendInvoiceRegisterSeeder";
    public IReadOnlyCollection<string> Dependencies =>
        ["ERPV2.MainAccountSeeder", "ERPV2.LedgerSeeder", "ERPV2.VendPostingSeeder", "ERPV2.LedgerJournalNameSeeder"];

    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        // Own structure on a company without the baseline; under BS/PL, which own every range, on one with it.
        var codes = GeneralLedgerSeedExample.InvoiceRegisterAccounts;
        var combinations = await ExampleAccountStructure.EnsureAsync(c, "APV2-IR", "Invoice register example main accounts",
            string.Join(';', codes), codes, ct);
        if (combinations.Count != codes.Count) throw new InvalidOperationException("Invoice register example main accounts are missing.");

        var sequence = await c.RequireAsync<SysNumberSequence>(x => x.NumberSequence == "APV2-VOUCH", ct);
        foreach (var (code, name, type) in new[]
        {
            (RegisterJournalName, "Vendor invoice register (demo)", LedgerJournalType.PurchaseLedger),
            (ApprovalJournalName, "Vendor invoice approval (demo)", LedgerJournalType.Approval)
        })
            await c.EnsureAsync<LedgerJournalName>(x => x.JournalName == code,
                new() { JournalName = code, Name = name, JournalType = type, NumberSequenceTable = sequence.RecId, CurrencyCode = "SAR" }, ct);

        var rule = await c.Rows<VendLedgerAccounts>()
            .SingleOrDefaultAsync(x => x.PostingProfile == "APV2" && x.AccountCode == AccountCode.Group && x.Num == "APV2", ct)
            ?? throw new InvalidOperationException("The APV2 vendor posting profile line is missing.");
        if (rule.PurchasingLedgerDimension == 0) rule.PurchasingLedgerDimension = combinations[GeneralLedgerSeedExample.InvoiceRegisterArrival];
        if (rule.PurchasingOffsetLedgerDimension == 0) rule.PurchasingOffsetLedgerDimension = combinations[GeneralLedgerSeedExample.InvoiceRegisterOffset];
        await c.Db.SaveChangesAsync(ct);
    }
}
