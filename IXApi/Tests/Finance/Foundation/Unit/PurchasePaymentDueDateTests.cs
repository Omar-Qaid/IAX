using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Foundation.PaymentTerms;
using Xunit;
namespace IAX.IXApi.Tests;
public class PurchasePaymentDueDateTests
{
    [Theory]
    [InlineData(2026, 1, 31, 1, 0, 2026, 2, 28)]
    [InlineData(2028, 1, 31, 1, 0, 2028, 2, 29)]
    [InlineData(2026, 10, 27, 0, 30, 2026, 11, 26)]
    public void Net_terms_apply_months_then_days(int y,int m,int d,int months,int days,int ey,int em,int ed)
    {
        Assert.Equal(new DateTime(ey,em,ed), PaymentDueDateCalculator.Calculate(new DateTime(y,m,d),
            new PaymTerm { PaymMethod=PaymMethod.Net, NumOfMonths=months, NumOfDays=days }));
    }
    [Fact]
    public void Unsupported_calendar_is_rejected_instead_of_silently_using_invoice_date()
    {
        Assert.Throws<InvalidOperationException>(() => PaymentDueDateCalculator.Calculate(DateTime.Today,
            new PaymTerm { PaymDayId="CUSTOM" }));
    }
    [Fact]
    public void Cash_on_delivery_uses_invoice_date()
    {
        var date=new DateTime(2026,10,27);
        Assert.Equal(date,PaymentDueDateCalculator.Calculate(date,new PaymTerm {PaymMethod=PaymMethod.COD}));
    }
}
public class PaymentDayDueDateTests
{
    private static PaymTerm Net30 => new() { PaymMethod = PaymMethod.Net, NumOfDays = 30, PaymDayId = "PD" };

    [Fact]
    public void Week_line_moves_due_date_to_the_next_named_weekday()
    {
        // 2026-03-01 + 30 days = 2026-03-31 (Tuesday); next Thursday is 2026-04-02.
        var lines = new[] { new PaymDayLine { WeekMonth = WeekMonth.Week, DayOfWeek = WeekDays.Thursday } };
        Assert.Equal(new DateTime(2026, 4, 2), PaymentDueDateCalculator.Calculate(new DateTime(2026, 3, 1), Net30, lines));
    }

    [Fact]
    public void Month_line_past_month_end_falls_on_the_last_day()
    {
        // 2026-01-20 + 30 days = 2026-02-19; day 31 in February falls on 2026-02-28.
        var lines = new[] { new PaymDayLine { WeekMonth = WeekMonth.Month, DayOfMonth = 31 } };
        Assert.Equal(new DateTime(2026, 2, 28), PaymentDueDateCalculator.Calculate(new DateTime(2026, 1, 20), Net30, lines));
    }

    [Fact]
    public void Due_date_already_on_a_payment_day_is_kept()
    {
        var lines = new[] { new PaymDayLine { WeekMonth = WeekMonth.Month, DayOfMonth = 15 } };
        Assert.Equal(new DateTime(2026, 5, 15), PaymentDueDateCalculator.Calculate(new DateTime(2026, 4, 15), Net30, lines));
    }
}
