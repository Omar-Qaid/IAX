using FluentValidation;
using IAX.IXApi.Shared.Application.Validation;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable;

public sealed class CustBankAccountDtoValidator : BaseValidator<CustBankAccountDto>
{
    public CustBankAccountDtoValidator()
    {
        RuleFor(x => x.AccountId).NotEmpty().MaximumLength(10);
        RuleFor(x => x.CustAccount).NotEmpty().MaximumLength(20);
        RuleFor(x => x.Name).MaximumLength(150);
        RuleFor(x => x.AccountNum).MaximumLength(48);
        RuleFor(x => x.BankIBAN).MaximumLength(48);
        RuleFor(x => x.SWIFTNo).MaximumLength(20);
        RuleFor(x => x.CurrencyCode).MaximumLength(3);
        RuleFor(x => x.BankAccountType).IsInEnum();
        RuleFor(x => x.BankCodeType).IsInEnum();
    }
}
