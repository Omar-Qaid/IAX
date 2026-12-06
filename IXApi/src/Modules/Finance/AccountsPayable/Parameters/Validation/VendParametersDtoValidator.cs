using IAX.IXApi.Modules.Finance.Common;
using FluentValidation;
using IAX.IXApi.Shared.Application.Validation;

namespace IAX.IXApi.Modules.Finance.AccountsPayable;

public class VendParametersDtoValidator : BaseValidator<VendParametersDto>
{
    public VendParametersDtoValidator()
    {
        RuleFor(x => x.PostingProfile).MaximumLength(FieldLengths.PostingProfile);
        RuleFor(x => x.AdvancePostingProfile).MaximumLength(FieldLengths.PostingProfile);
        RuleFor(x => x.TotalPriceTolerancePercentage).InclusiveBetween(0m, 100m)
            .WithMessage("The invoice price match tolerance must be a percentage between 0 and 100.");
        RuleFor(x => x.MatchingPolicy).IsInEnum()
            .WithMessage("The matching policy must be None, TwoWay or ThreeWay.");
        RuleFor(x => x.PostPackingSlip).IsInEnum();
        RuleFor(x => x.UseInvoiceMatching).IsInEnum();
        RuleFor(x => x.UseTotalPriceMatching).IsInEnum();
        RuleFor(x => x.MatchingPolicyAllowOverride).IsInEnum();
        RuleFor(x => x.UseExtendedPriceMatching).IsInEnum();
        RuleFor(x => x.ExtendedPriceTolerancePercentage).InclusiveBetween(0m, 100m)
            .WithMessage("The net unit price match tolerance must be a percentage between 0 and 100.");
        RuleFor(x => x.ExtendedPriceToleranceAmount).GreaterThanOrEqualTo(0m)
            .WithMessage("The net unit price match tolerance amount cannot be negative.");
    }
}
