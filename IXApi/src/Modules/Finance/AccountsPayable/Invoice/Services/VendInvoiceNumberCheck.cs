using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.AccountsPayable;

/// <summary>
/// D365 VendParameters.CheckInvoice (ReuseVoucher): NoDuplicate refuses a vendor invoice number already
/// posted for the vendor; NoDuplicateInYear refuses it only within the same fiscal year;
/// AcceptDuplicate and WarnDuplicate allow it (the warning is returned).
/// </summary>
internal static class VendInvoiceNumberCheck
{
    public static async Task<(string? Refusal, string? Warning)> CheckAsync(DbContext db, string area, string invoiceAccount,
        string invoiceId, DateTime invoiceDate, CancellationToken ct)
    {
        var used = await db.Set<VendInvoiceJour>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.InvoiceAccount == invoiceAccount && x.InvoiceId == invoiceId)
            .Select(x => x.InvoiceDate).ToListAsync(ct);
        if (used.Count == 0) return (null, null);
        var policy = db.Model.FindEntityType(typeof(VendParameters)) is null ? ReuseVoucher.NoDuplicate
            : await db.Set<VendParameters>().AsNoTracking().Where(x => x.DataAreaId == area)
                .OrderBy(x => x.Key).Select(x => (ReuseVoucher?)x.CheckInvoice).FirstOrDefaultAsync(ct) ?? ReuseVoucher.NoDuplicate;
        var duplicate = $"Vendor invoice '{invoiceId}' has already been posted for this vendor.";
        switch (policy)
        {
            case ReuseVoucher.AcceptDuplicate: return (null, null);
            case ReuseVoucher.WarnDuplicate: return (null, "Warning: " + duplicate);
            case ReuseVoucher.NoDuplicateInYear:
                var (start, end) = await FiscalYearAsync(db, area, invoiceDate, ct);
                return used.Any(d => d.Date >= start && d.Date <= end)
                    ? ($"Vendor invoice '{invoiceId}' has already been posted for this vendor in the same fiscal year.", null)
                    : (null, null);
            default: return (duplicate, null);
        }
    }

    /// <summary>The ledger's fiscal year that contains the date; the calendar year if none is set up.</summary>
    private static async Task<(DateTime Start, DateTime End)> FiscalYearAsync(DbContext db, string area, DateTime date, CancellationToken ct)
    {
        if (db.Model.FindEntityType(typeof(FiscalCalendarYear)) is not null && db.Model.FindEntityType(typeof(Ledger)) is not null)
        {
            var calendar = await db.Set<Ledger>().AsNoTracking().Where(x => x.DataAreaId == area).Select(x => x.FiscalCalendar).FirstOrDefaultAsync(ct);
            var year = await db.Set<FiscalCalendarYear>().AsNoTracking()
                .Where(x => x.FiscalCalendar == calendar && x.StartDate <= date && x.EndDate >= date)
                .Select(x => new { x.StartDate, x.EndDate }).FirstOrDefaultAsync(ct);
            if (year != null) return (year.StartDate.Date, year.EndDate.Date);
        }
        return (new DateTime(date.Year, 1, 1), new DateTime(date.Year, 12, 31));
    }
}
