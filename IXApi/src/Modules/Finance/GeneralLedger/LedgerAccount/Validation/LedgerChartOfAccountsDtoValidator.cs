using FluentValidation;
using IAX.IXApi.Shared.Application.Validation;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.LedgerAccount.Validation;

public sealed class LedgerChartOfAccountsDtoValidator : BaseValidator<LedgerChartOfAccountsDto>
{
    public LedgerChartOfAccountsDtoValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(Modules.Finance.Common.FieldLengths.Name);
        RuleFor(x => x.Description).MaximumLength(Modules.Finance.Common.FieldLengths.Description);
        RuleFor(x => x.MainAccountFormatMask).MaximumLength(Modules.Finance.Common.FieldLengths.MainAccountFormatMask);
    }
}
