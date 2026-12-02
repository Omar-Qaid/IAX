using IAX.IXApi.Shared.Application.Validation;
using FluentValidation;
using IAX.IXApi.Modules.Finance.Common;

namespace IAX.IXApi.Modules.Finance.Foundation.Currency
{
    public class CurrencyDtoValidator : BaseValidator<CurrencyDto>
    {
        public CurrencyDtoValidator()
        {
            RuleFor(x => x.CurrencyCode).NotEmpty().MaximumLength(FieldLengths.CurrencyCode);
            RuleFor(x => x.CurrencyCodeIso).NotEmpty().MaximumLength(FieldLengths.CurrencyCodeIso);
            RuleFor(x => x.Txt).MaximumLength(FieldLengths.Txt);
            RuleFor(x => x.Symbol).MaximumLength(FieldLengths.Symbol);
            // D365 rounds sales/purchase totals and prices by these rules and posts the difference
            // to the round-off account. That engine is not implemented: amounts round to 0.01
            // (Ordinary), so only rules that give the same result are accepted.
            RuleFor(x => x.RoundOffSales).Must(BasicRule).WithMessage(Refused("Sales order rounding"));
            RuleFor(x => x.RoundOffPurch).Must(BasicRule).WithMessage(Refused("Purchase order rounding"));
            RuleFor(x => x.RoundOffPrice).Must(BasicRule).WithMessage(Refused("Price rounding"));
            RuleFor(x => x.RoundOffTypeSales).Equal(RoundOffType.Ordinary).WithMessage(Refused("Sales order rounding method"));
            RuleFor(x => x.RoundOffTypePurch).Equal(RoundOffType.Ordinary).WithMessage(Refused("Purchase order rounding method"));
            RuleFor(x => x.RoundOffTypePrice).Equal(RoundOffType.Ordinary).WithMessage(Refused("Price rounding method"));
            RuleFor(x => x.LtmRoundOffLineAmount).Equal(0m).WithMessage("Line amount rounding is a localization feature outside the basic scope.");
            RuleFor(x => x.LtmRoundOffTypeLineAmount).Equal(RoundOffType.Ordinary).WithMessage("Line amount rounding is a localization feature outside the basic scope.");
        }

        private static bool BasicRule(decimal value) => value is 0m or 0.01m;

        private static string Refused(string setting) =>
            $"{setting}: only 0.01 Ordinary rounding is applied; other rules (and posting the round-off difference) are not implemented.";
    }
}
