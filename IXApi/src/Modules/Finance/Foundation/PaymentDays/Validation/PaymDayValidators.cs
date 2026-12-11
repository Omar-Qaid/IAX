using FluentValidation;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Validation;

namespace IAX.IXApi.Modules.Finance.Foundation.PaymentDays;

public sealed class PaymDayDtoValidator : BaseValidator<PaymDayDto>
{
    public PaymDayDtoValidator()
    {
        RuleFor(x => x.PaymDayId).NotEmpty().MaximumLength(FieldLengths.PaymDayId);
        RuleFor(x => x.Description).MaximumLength(FieldLengths.Description);
    }
}

/// <summary>D365 PaymDayLine: a Week line names a weekday, a Month line a day 1-31.</summary>
public sealed class PaymDayLineDtoValidator : BaseValidator<PaymDayLineDto>
{
    public PaymDayLineDtoValidator()
    {
        RuleFor(x => x.PaymDayId).NotEmpty().MaximumLength(FieldLengths.PaymDayId);
        RuleFor(x => x.WeekMonth).IsInEnum();
        RuleFor(x => x.DayOfWeek).IsInEnum();
        RuleFor(x => x.DayOfWeek).NotEqual(WeekDays.None).When(x => x.WeekMonth == WeekMonth.Week)
            .WithMessage("Select the day of the week.");
        RuleFor(x => x.DayOfMonth).InclusiveBetween(1, 31).When(x => x.WeekMonth == WeekMonth.Month)
            .WithMessage("The day of the month must be between 1 and 31.");
    }
}
