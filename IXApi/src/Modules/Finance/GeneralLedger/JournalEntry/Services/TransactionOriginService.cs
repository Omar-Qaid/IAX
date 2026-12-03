using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.AccountsPayable;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Tax;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.JournalEntry;

/// <summary>
/// D365 Transaction origin: the ledger lines of a voucher together with the subledger transactions
/// that posted them, so a user can see which document produced each amount.
/// <para>
/// Sources read: GeneralJournalAccountEntry (Ledger), TaxTrans (Sales tax), CustTrans (Customer) and
/// VendTrans (Vendor). Inventory and bank postings are not stored in a table this module reads, so
/// they are not listed rather than guessed. Settlement offsets on TaxTrans are listed as posted.
/// </para>
/// </summary>
public sealed class TransactionOriginService(IUnitOfWork unitOfWork, ICurrentUserService currentUser)
    : ITransactionOriginService
{
    private DbContext Db => unitOfWork.Context;

    public async Task<(IReadOnlyList<TransactionOriginRow>? Rows, string? Error)> GetAsync(
        string voucher, DateTime? transDate, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var trimmed = (voucher ?? string.Empty).Trim();
        if (trimmed.Length == 0) return (null, "A voucher is required.");
        var day = transDate?.Date;
        var next = day?.AddDays(1);

        var ledgers = await Db.Set<Entities.Ledger>().AsNoTracking()
            .Where(x => x.DataAreaId == area).Take(2).ToListAsync(ct);
        if (ledgers.Count != 1) return (null, "Exactly one ledger is required for the selected company.");
        var ledger = ledgers[0].RecId;

        var ledgerLines = await (from line in Db.Set<GeneralJournalAccountEntry>().AsNoTracking()
                                 join entry in Db.Set<GeneralJournalEntry>().AsNoTracking()
                                     on line.GeneralJournalEntry equals entry.RecId
                                 join account in Db.Set<MainAccount>().AsNoTracking()
                                     on line.MainAccount equals account.RecId into accounts
                                 from account in accounts.DefaultIfEmpty()
                                 where entry.Ledger == ledger && entry.SubledgerVoucher == trimmed
                                     && (day == null || (entry.AccountingDate >= day && entry.AccountingDate < next))
                                 orderby line.RecId
                                 select new TransactionOriginRow(
                                     "L" + line.RecId, "Ledger", entry.SubledgerVoucher, entry.AccountingDate,
                                     line.LedgerAccount, account == null ? string.Empty : account.Name, line.Text,
                                     line.TransactionCurrencyCode, line.TransactionCurrencyAmount,
                                     line.AccountingCurrencyAmount, line.ReportingCurrencyAmount,
                                     "GeneralJournalAccountEntry")).ToListAsync(ct);

        var taxLines = await (from tax in Db.Set<TaxTrans>().AsNoTracking()
                              join code in Db.Set<TaxTable>().AsNoTracking()
                                  on new { tax.DataAreaId, tax.TaxCode } equals new { code.DataAreaId, code.TaxCode } into codes
                              from code in codes.DefaultIfEmpty()
                              where tax.DataAreaId == area && tax.Voucher == trimmed
                                  && (day == null || (tax.TransDate >= day && tax.TransDate < next))
                              orderby tax.RecId
                              select new TransactionOriginRow(
                                  "T" + tax.RecId, "SalesTax", tax.Voucher, tax.TransDate, tax.TaxCode,
                                  code == null ? string.Empty : code.TaxName, string.Empty, tax.CurrencyCode,
                                  tax.TaxAmountCur, tax.TaxAmount, tax.TaxAmountRep, "TaxTrans")).ToListAsync(ct);

        var customerLines = await (from trans in Db.Set<CustTrans>().AsNoTracking()
                                   join customer in Db.Set<CustTable>().AsNoTracking()
                                       on new { trans.DataAreaId, trans.AccountNum } equals new { customer.DataAreaId, customer.AccountNum } into customers
                                   from customer in customers.DefaultIfEmpty()
                                   join party in Db.Set<DirPartyTable>().AsNoTracking()
                                       on customer.Party equals party.RecId into parties
                                   from party in parties.DefaultIfEmpty()
                                   where trans.DataAreaId == area && trans.Voucher == trimmed
                                       && (day == null || (trans.TransDate >= day && trans.TransDate < next))
                                   orderby trans.RecId
                                   select new TransactionOriginRow(
                                       "C" + trans.RecId, "Customer", trans.Voucher, trans.TransDate, trans.AccountNum,
                                       party == null ? string.Empty : party.Name, trans.Txt, trans.CurrencyCode,
                                       trans.AmountCur, trans.AmountMst, trans.ReportingCurrencyAmount,
                                       "CustTrans")).ToListAsync(ct);

        var vendorLines = await (from trans in Db.Set<VendTrans>().AsNoTracking()
                                 join vendor in Db.Set<VendTable>().AsNoTracking()
                                     on new { trans.DataAreaId, trans.AccountNum } equals new { vendor.DataAreaId, vendor.AccountNum } into vendors
                                 from vendor in vendors.DefaultIfEmpty()
                                 join party in Db.Set<DirPartyTable>().AsNoTracking()
                                     on vendor.Party equals party.RecId into parties
                                 from party in parties.DefaultIfEmpty()
                                 where trans.DataAreaId == area && trans.Voucher == trimmed
                                     && (day == null || (trans.TransDate >= day && trans.TransDate < next))
                                 orderby trans.RecId
                                 select new TransactionOriginRow(
                                     "V" + trans.RecId, "Vendor", trans.Voucher, trans.TransDate, trans.AccountNum,
                                     party == null ? string.Empty : party.Name, trans.Txt, trans.CurrencyCode,
                                     trans.AmountCur, trans.AmountMst, 0m, "VendTrans")).ToListAsync(ct);

        return (ledgerLines.Concat(taxLines).Concat(customerLines).Concat(vendorLines).ToList(), null);
    }

    /// <summary>
    /// Audit trail: one entry per general journal entry the voucher posted. The type is the journal
    /// category the posting recorded; the description is the document number when one was stored.
    /// </summary>
    public async Task<(IReadOnlyList<AuditTrailRow>? Rows, string? Error)> GetAuditTrailAsync(
        string voucher, DateTime? transDate, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var trimmed = (voucher ?? string.Empty).Trim();
        if (trimmed.Length == 0) return (null, "A voucher is required.");
        var day = transDate?.Date;
        var next = day?.AddDays(1);
        var ledgers = await Db.Set<Entities.Ledger>().AsNoTracking()
            .Where(x => x.DataAreaId == area).Take(2).ToListAsync(ct);
        if (ledgers.Count != 1) return (null, "Exactly one ledger is required for the selected company.");
        var ledger = ledgers[0].RecId;

        var entries = await Db.Set<GeneralJournalEntry>().AsNoTracking()
            .Where(x => x.Ledger == ledger && x.SubledgerVoucher == trimmed
                && (day == null || (x.AccountingDate >= day && x.AccountingDate < next)))
            .OrderBy(x => x.RecId)
            .Select(x => new { x.RecId, x.CreatedTransactionId, x.JournalCategory, x.DocumentNumber, x.JournalNumber, x.CreatedBy, x.CreatedAt })
            .ToListAsync(ct);
        return (entries.Select(x => new AuditTrailRow(
            x.CreatedTransactionId != 0 ? x.CreatedTransactionId : x.RecId,
            x.JournalCategory.ToString(),
            x.DocumentNumber,
            x.CreatedBy ?? string.Empty,
            x.CreatedAt,
            x.JournalNumber)).ToList(), null);
    }
}
