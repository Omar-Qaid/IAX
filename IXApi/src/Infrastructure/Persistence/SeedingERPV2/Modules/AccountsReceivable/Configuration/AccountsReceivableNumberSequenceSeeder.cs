using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.AccountsPayable;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Finance.AccountsReceivable.CollectionLetters;
using IAX.IXApi.Modules.Administration.NumberSequences;
using IAX.IXApi.Modules.Finance.Inventory.InventTable;
using IAX.IXApi.Modules.Finance.Inventory.ProductCategories.Entities;
using IAX.IXApi.Modules.Finance.Foundation.Dimensions.LedgerDimension;
using IAX.IXApi.Modules.Finance.Foundation.Dimensions.AccountStructure;
using Microsoft.EntityFrameworkCore;
namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.AccountsReceivable;
public sealed class AccountsReceivableNumberSequenceSeeder : IDataSeeder
{
    public string Id => "ERPV2.AccountsReceivableNumberSequenceSeeder";
    public IReadOnlyCollection<string> Dependencies => [];
    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        // Voucher, LedgerJournalTable, InventDim and InventTransId are shared with the purchase
        // example and stay owned by its sequence seeder; only the sales documents are added here.
        foreach (var key in new[] { "ARV2-CUST", "ARV2-VOUCH", "ARV2-PAY", "SalesTable", "CustConfirmJour",
            "CustPackingSlipJour", "CustInvoiceTable", "CustInvoiceJour", "CustSettlement", CustCollectionLetterService.NumberSequence })
        {
            var prefix = key switch { "SalesTable" => "AR2SO", "CustConfirmJour" => "AR2CF", "CustPackingSlipJour" => "AR2PS",
                "CustInvoiceTable" => "AR2FT", "CustInvoiceJour" => "AR2IV", "CustSettlement" => "AR2ST",
                CustCollectionLetterService.NumberSequence => "AR2CL", _ => key };
            // A number sequence is unique across the installation, not per company, so an existing one is
            // found wherever it was set up and only a sequence nobody owns yet is added. Its number format
            // and range stay the installation's; the range is still checked for usability below.
            var sequence = await c.Db.Set<SysNumberSequence>().IgnoreQueryFilters()
                    .FirstOrDefaultAsync(x => x.NumberSequence == key && !x.IsDeleted, ct)
                ?? await c.AddMissingAsync<SysNumberSequence>(x => x.NumberSequence == key,
                    new() { NumberSequence = key, Txt = "AR example vouchers", Format = prefix + "-######",
                        AnnotatedFormat = prefix + "-{SEQ}", Lowest = 1, Highest = 999999, NextRec = 1,
                        InUse = 1, Blocked = 0, Manual = 0, NoIncrement = 0 }, ct);
            if ((sequence.NextRec ?? 0) < 1 || sequence.NextRec > sequence.Highest) throw new InvalidOperationException("AR voucher sequence is invalid or exhausted.");
        }
    }
}
