using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.Foundation.PaymentTerms;

public static class PaymentDueDateCalculator
{
    /// <summary>The due date for the terms, with the terms' payment day (D365 PaymDay) loaded from the company.</summary>
    public static async Task<DateTime> CalculateAsync(DbContext db, string area, DateTime invoiceDate, PaymTerm term, CancellationToken ct)
    {
        IReadOnlyList<PaymDayLine>? lines = null;
        if (!string.IsNullOrWhiteSpace(term.PaymDayId))
        {
            if (!await db.Set<PaymDay>().AnyAsync(x => x.DataAreaId == area && x.PaymDayId == term.PaymDayId, ct))
                throw new InvalidOperationException($"Payment day '{term.PaymDayId}' of the payment terms was not found in this company.");
            lines = await db.Set<PaymDayLine>().AsNoTracking()
                .Where(x => x.DataAreaId == area && x.PaymDayId == term.PaymDayId).ToListAsync(ct);
        }
        return Calculate(invoiceDate, term, lines);
    }

    public static DateTime Calculate(DateTime invoiceDate, PaymTerm term, IReadOnlyList<PaymDayLine>? paymentDayLines = null)
    {
        // A payment schedule (PaymSched) is applied after this: the due date here is the first installment's,
        // and PaymentScheduleOpenRows splits the open transaction into one row per installment.
        if (term.CutOffDay != 0 || term.AdditionalMonths != 0)
            throw new InvalidOperationException("Cutoff day and additional months on payment terms are not supported.");
        if (!string.IsNullOrWhiteSpace(term.PaymDayId) && paymentDayLines is not { Count: > 0 })
            throw new InvalidOperationException($"Payment day '{term.PaymDayId}' has no payment day lines.");
        if (term.NumOfMonths < 0 || term.NumOfDays < 0 || term.AdditionalMonths < 0)
            throw new InvalidOperationException("Payment-term offsets cannot be negative.");
        var date = invoiceDate.Date;
        var due = term.PaymMethod switch
        {
            PaymMethod.COD => date,
            PaymMethod.Net => date.AddMonths(term.NumOfMonths).AddDays(term.NumOfDays),
            PaymMethod.CurrentMonth => new DateTime(date.Year, date.Month, DateTime.DaysInMonth(date.Year, date.Month))
                .AddMonths(term.NumOfMonths).AddDays(term.NumOfDays),
            _ => throw new InvalidOperationException("The configured payment-term method is not supported for invoice due-date calculation.")
        };
        // D365 PaymDay: the calculated due date moves forward to the first payment day on or after it.
        return term.PaymMethod == PaymMethod.COD || paymentDayLines is not { Count: > 0 } ? due : NextPaymentDay(due, paymentDayLines);
    }

    /// <summary>The first date on or after the date that a Week line (weekday) or Month line (day of month) names.
    /// A day of month beyond the month's length falls on its last day.</summary>
    public static DateTime NextPaymentDay(DateTime date, IReadOnlyList<PaymDayLine> lines)
    {
        for (var d = date.Date; d <= date.Date.AddDays(62); d = d.AddDays(1))
        {
            var weekday = d.DayOfWeek == DayOfWeek.Sunday ? WeekDays.Sunday : (WeekDays)(int)d.DayOfWeek;
            var lastDay = DateTime.DaysInMonth(d.Year, d.Month);
            if (lines.Any(l => l.WeekMonth == WeekMonth.Week ? l.DayOfWeek == weekday
                    : l.DayOfMonth > 0 && Math.Min(l.DayOfMonth, lastDay) == d.Day))
                return d;
        }
        throw new InvalidOperationException("The payment day lines do not name a valid weekday or day of month.");
    }
}
