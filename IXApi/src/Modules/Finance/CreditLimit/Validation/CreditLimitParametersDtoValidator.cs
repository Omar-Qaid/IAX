using FluentValidation;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Validation;

namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

public sealed class CreditLimitParametersDtoValidator : BaseValidator<CreditLimitParametersDto>
{
    public CreditLimitParametersDtoValidator()
    {
        RuleFor(x => x.CreditMaxCheck).IsInEnum();
        RuleFor(x => x.CreditLimitCheckSales).IsInEnum();
        RuleFor(x => x.CreditLimitCheckFreeInvoice).IsInEnum();
        RuleFor(x => x.CreditError).IsInEnum();
        RuleFor(x => x.CreditLineError).IsInEnum()
            .NotEqual(CreditLineErrorType.MCRReview)
            .WithMessage("Credit review on order lines is a Retail (call center) feature outside the basic scope.");
    }
}
