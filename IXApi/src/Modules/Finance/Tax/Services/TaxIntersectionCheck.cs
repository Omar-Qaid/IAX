using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.Tax;

/// <summary>
/// D365 TaxParameters.CheckIntersection: warn when a line's sales tax group and item sales tax
/// group have no sales tax code in common (the line would carry no tax).
/// </summary>
public static class TaxIntersectionCheck
{
    public static async Task<string?> WarningAsync(DbContext db, string area, string? taxGroup, string? taxItemGroup, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(taxGroup) || string.IsNullOrWhiteSpace(taxItemGroup)) return null;
        if ((await TaxParametersService.PeekAsync(db, area, ct))?.CheckIntersection != NoYes.Yes) return null;
        var groupCodes = await db.Set<TaxGroupData>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.TaxGroup == taxGroup).Select(x => x.TaxCode).ToListAsync(ct);
        var shared = await db.Set<TaxOnItem>().AsNoTracking()
            .AnyAsync(x => x.DataAreaId == area && x.TaxItemGroup == taxItemGroup && groupCodes.Contains(x.TaxCode), ct);
        return shared ? null
            : $"Warning: sales tax group '{taxGroup}' and item sales tax group '{taxItemGroup}' have no sales tax code in common.";
    }
}
