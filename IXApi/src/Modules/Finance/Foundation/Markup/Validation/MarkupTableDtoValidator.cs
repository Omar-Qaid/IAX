using FluentValidation;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Validation;

namespace IAX.IXApi.Modules.Finance.Foundation.Markup;

public sealed class MarkupTableDtoValidator : BaseValidator<MarkupTableDto>
{
    public MarkupTableDtoValidator()
    {
        RuleFor(x => x.MarkupCode).NotEmpty().MaximumLength(FieldLengths.MarkupCode);
        RuleFor(x => x.Txt).NotEmpty().MaximumLength(FieldLengths.Txt);
        // Settings outside basic charges (invoice matching, Intrastat, Commerce, withholding tax) have no
        // engine here: they stay at their defaults rather than implying behavior that does not happen.
        const string unsupported = "is not supported in the basic charges setup.";
        RuleFor(x => x.UseInMatching).Equal(NoYes.No).WithMessage("Use in matching " + unsupported);
        RuleFor(x => x.MaxAmount).Equal(0m).WithMessage("Maximum amount " + unsupported);
        RuleFor(x => x.McrBrokerContractFee).Equal(NoYes.No).WithMessage("Broker contract fee " + unsupported);
        RuleFor(x => x.IncludeIntoIntrastatInvoiceValue).Equal(NoYes.No).WithMessage("Intrastat invoice value " + unsupported);
        RuleFor(x => x.IncludeIntoIntrastatStatisticalValue).Equal(NoYes.No).WithMessage("Intrastat statistical value " + unsupported);
        RuleFor(x => x.IsShipping).Equal(NoYes.No).WithMessage("Shipping charge " + unsupported);
        RuleFor(x => x.Refundable).Equal(NoYes.No).WithMessage("Refundable " + unsupported);
        RuleFor(x => x.McrProrate).Equal(NoYes.No).WithMessage("Prorate " + unsupported);
        RuleFor(x => x.TaxRateType).Equal(0).WithMessage("Tax rate type " + unsupported);
        RuleFor(x => x.TaxWithholdItemGroup).Equal(0).WithMessage("Withholding tax item group " + unsupported);
    }
}
