using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Finance.AccountsReceivable.Confirm;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

/// <summary>Where the credit limit is checked.</summary>
public enum CreditCheckPoint
{
    /// <summary>Sales order confirmation, packing slip and invoice (CustParameters.CreditLimitCheckSales).</summary>
    SalesPosting,
    /// <summary>Sales order line entry (CustParameters.CreditLineError).</summary>
    SalesLine,
    /// <summary>Free text invoice posting (CustParameters.CreditLimitCheckFreeInvoice).</summary>
    FreeTextInvoice
}

/// <summary>Refused: the operation must stop. Otherwise <see cref="Message"/> may carry a warning.</summary>
public sealed record CreditLimitResult(bool Refused, string? Message)
{
    public static readonly CreditLimitResult Ok = new(false, null);
}

/// <summary>
/// D365 basic credit limit (Credit limit management module). The customer's credit limit
/// (CustTable.CreditMax, MandatoryCreditLimit) is compared with its exposure in the accounting
/// currency, built according to CustParameters.CreditMaxCheck:
/// Balance = open balance; BalanceDelivered = balance + delivered, not yet invoiced;
/// BalanceAll = balance + every open sales order amount not yet invoiced.
/// A zero credit limit means "no limit" unless the customer's limit is mandatory.
/// </summary>
internal sealed class CreditLimitCheck(DbContext db)
{
    public async Task<CreditLimitResult> CheckAsync(string area, IEnumerable<string> accounts, CreditCheckPoint point,
        DateTime date, CancellationToken ct, decimal additionalExposureMst = 0m)
    {
        if (db.Model.FindEntityType(typeof(CustTable)) is null) return CreditLimitResult.Ok;
        var parameters = db.Model.FindEntityType(typeof(CustParameters)) is null ? null
            : await db.Set<CustParameters>().AsNoTracking()
                .Where(x => x.DataAreaId == area).OrderBy(x => x.Key).FirstOrDefaultAsync(ct);
        var enabled = point switch
        {
            CreditCheckPoint.FreeTextInvoice => parameters?.CreditLimitCheckFreeInvoice == NoYes.Yes,
            CreditCheckPoint.SalesLine => parameters?.CreditLimitCheckSales == NoYes.Yes,
            _ => parameters == null || parameters.CreditLimitCheckSales == NoYes.Yes,
        };
        if (!enabled) return CreditLimitResult.Ok;
        var mode = parameters?.CreditMaxCheck ?? TypeOfCreditmaxCheck.None;
        foreach (var accountNum in accounts.Where(x => !string.IsNullOrWhiteSpace(x)).Distinct())
        {
            var customer = await db.Set<CustTable>().AsNoTracking()
                .FirstOrDefaultAsync(x => x.DataAreaId == area && x.AccountNum == accountNum, ct);
            if (customer == null) continue;
            // None checks only customers whose credit limit is mandatory (against their balance).
            if (mode == TypeOfCreditmaxCheck.None && customer.MandatoryCreditLimit != NoYes.Yes) continue;
            if (customer.CreditMax <= 0m && customer.MandatoryCreditLimit != NoYes.Yes) continue;
            // Only pass a document amount not already represented in open balances or sales orders.
            var exposure = await ExposureAsync(area, accountNum, mode, date, ct) + additionalExposureMst;
            // A mandatory credit limit of zero allows no credit at all.
            var noCredit = customer.MandatoryCreditLimit == NoYes.Yes && customer.CreditMax <= 0m;
            if (!noCredit && exposure <= customer.CreditMax) continue;
            var message = noCredit
                ? $"Customer '{accountNum}' has a mandatory credit limit of zero."
                : $"Customer '{accountNum}' balance {exposure} exceeds the credit limit {customer.CreditMax}.";
            var refused = point switch
            {
                CreditCheckPoint.SalesLine => parameters?.CreditLineError != CreditLineErrorType.Warning,
                _ => parameters == null || parameters.CreditError == NoYes.Yes,
            };
            return new CreditLimitResult(refused, refused ? message : "Warning: " + message);
        }
        return CreditLimitResult.Ok;
    }

    /// <summary>The customer's exposure in the accounting currency for the configured check type.</summary>
    public async Task<decimal> ExposureAsync(string area, string accountNum, TypeOfCreditmaxCheck mode, DateTime date, CancellationToken ct)
    {
        var balance = await db.Set<CustTransOpen>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.AccountNum == accountNum).SumAsync(x => x.AmountMst, ct);
        if (mode is TypeOfCreditmaxCheck.BalanceDelivered or TypeOfCreditmaxCheck.BalanceAll)
            balance += await new SalesOrderTotals(db).UnbilledExposureAsync(area, accountNum,
                mode == TypeOfCreditmaxCheck.BalanceAll, date, ct);
        return balance;
    }
}
