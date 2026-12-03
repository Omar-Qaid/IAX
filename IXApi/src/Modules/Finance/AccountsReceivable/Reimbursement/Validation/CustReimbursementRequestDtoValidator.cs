using FluentValidation;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Validation;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable.Reimbursement;

public sealed class CustReimbursementRequestDtoValidator : BaseValidator<CustReimbursementRequestDto>
{
    public CustReimbursementRequestDtoValidator()
    {
        RuleFor(x => x.JournalName).NotEmpty().WithMessage("Select a daily journal name for the reimbursement voucher.");
        RuleFor(x => x.RequestId).NotEmpty().MaximumLength(FieldLengths.PaymReference);
    }
}
