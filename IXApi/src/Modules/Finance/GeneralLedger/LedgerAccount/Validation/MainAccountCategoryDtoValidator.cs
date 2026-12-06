using FluentValidation;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Validation;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.LedgerAccount.Validation;

public sealed class MainAccountCategoryDtoValidator : BaseValidator<MainAccountCategoryDto>
{
    public MainAccountCategoryDtoValidator()
    {
        RuleFor(x => x.AccountCategory).NotEmpty().MaximumLength(FieldLengths.AccountCategory);
        RuleFor(x => x.Description).NotEmpty().MaximumLength(FieldLengths.Description);
        RuleFor(x => x.AccountType).IsInEnum();
        RuleFor(x => x.Closed).IsInEnum();
        RuleFor(x => x.AccountCategoryDisplayOrder).GreaterThanOrEqualTo(0);
    }
}
