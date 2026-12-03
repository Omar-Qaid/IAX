using FluentValidation;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Validation;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.Reasons;

public sealed class ReasonTableDtoValidator : BaseValidator<ReasonTableDto>
{
    public ReasonTableDtoValidator()
    {
        RuleFor(x => x.Reason).NotEmpty().MaximumLength(10);
        RuleFor(x => x.Description).MaximumLength(60);
        RuleFor(x => x.Asset).Equal(NoYes.No).WithMessage("Fixed asset reasons are outside the basic scope.");
    }
}
