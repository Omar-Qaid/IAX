using FluentValidation;
using IAX.IXApi.Shared.Application.Validation;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable;

public class CustParametersDtoValidator : BaseValidator<CustParametersDto>
{
    private const string NotRead = " is not a D365 customer parameter and no operation reads it; it must stay empty.";

    public CustParametersDtoValidator()
    {
        // Saved-but-unused fields are refused rather than stored as if they worked.
        RuleFor(x => x.CreditLimit).Equal(0m).WithMessage("Credit limit" + NotRead);
        RuleFor(x => x.DlvReasonId).Empty().WithMessage("Delivery reason" + NotRead);
        RuleFor(x => x.InvoiceJournalName).Empty().WithMessage("Invoice journal name" + NotRead);
        RuleFor(x => x.PackingSlipJournalName).Empty().WithMessage("Packing slip journal name" + NotRead);
        RuleFor(x => x.CustNumSeqGroup).Empty().WithMessage("Number sequence group" + NotRead);
        RuleFor(x => x.PriceDiscJournalNamePrice).Empty().WithMessage("Price journal name" + NotRead);
        RuleFor(x => x.PriceDiscJournalNameLineDisc).Empty().WithMessage("Line discount journal name" + NotRead);
        RuleFor(x => x.PriceDiscJournalNameMultilineDisc).Empty().WithMessage("Multiline discount journal name" + NotRead);
        RuleFor(x => x.PriceDiscJournalNameTotalDisc).Empty().WithMessage("Total discount journal name" + NotRead);
        const string NoReasonRef = " needs the D365 reason reference table (ReasonTableRef), which is not implemented yet.";
        RuleFor(x => x.CancelPaymentReasonReq).Equal(IAX.IXApi.Modules.Finance.Common.NoYes.No).WithMessage("Reason for payment cancellation" + NoReasonRef);
        RuleFor(x => x.TransReversalReasonReq).Equal(IAX.IXApi.Modules.Finance.Common.NoYes.No).WithMessage("Reason for transaction reversal" + NoReasonRef);
        RuleFor(x => x.CreditNoteReasonReq).Equal(IAX.IXApi.Modules.Finance.Common.NoYes.No).WithMessage("Reason for credit note" + NoReasonRef);
        RuleFor(x => x.CreditLineError).NotEqual(IAX.IXApi.Modules.Finance.Common.CreditLineErrorType.MCRReview)
            .WithMessage("Credit review on order lines is a Retail (call center) feature outside the basic scope.");
        RuleFor(x => x.PostPackingSlip).IsInEnum();
        RuleFor(x => x.MinRefund).GreaterThanOrEqualTo(0m).WithMessage("Minimum reimbursement cannot be negative.");
        RuleFor(x => x.PriceDiscMandatory).Equal(IAX.IXApi.Modules.Finance.Common.NoYes.No).WithMessage("Mandatory trade agreement" + NotRead);
    }
}
