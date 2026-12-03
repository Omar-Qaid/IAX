using FluentValidation;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Validation;

namespace IAX.IXApi.Modules.Finance.Tax;

/// <summary>Options the sales tax engine does not calculate are refused by name, never stored as working.</summary>
public sealed class TaxParametersDtoValidator : BaseValidator<TaxParametersDto>
{
    private const string NotCalculated = " is not calculated by the basic sales tax engine.";

    public TaxParametersDtoValidator()
    {
        RuleFor(x => x.TaxCalculationDateType).NotEqual(TaxCalculationDateType.DeliveryDate)
            .WithMessage("Selecting sales tax rates by delivery (packing slip) date" + NotCalculated);
        RuleFor(x => x.CalculatePrinciple).Equal(TaxCalcPrin.Line)
            .WithMessage("Sales tax is calculated per line; calculation on the invoice total" + NotCalculated);
        RuleFor(x => x.ConditionalTax).Equal(NoYes.No).WithMessage("Conditional (cash-basis) sales tax" + NotCalculated);
        RuleFor(x => x).Must(x => !(x.TaxLessCashDisc == NoYes.Yes && x.ReverseOnCashDisc == NoYes.Yes))
            .WithMessage("Sales tax after cash discount and reversing sales tax on cash discount cannot both be Yes: the discount would reduce the tax twice.");
        RuleFor(x => x.CashDiscOnInvoice).Equal(NoYes.No).WithMessage("Cash discount on the invoice amount for sales tax" + NotCalculated);
        RuleFor(x => x.DelayTaxCalculation).Equal(NoYes.No).WithMessage("Delayed sales tax calculation" + NotCalculated);
        RuleFor(x => x.TaxOnOverpayment).Equal(NoYes.No).WithMessage("Sales tax on overpayment" + NotCalculated);
        RuleFor(x => x.MandatoryTaxDirection).Equal(NoYes.No).WithMessage("Mandatory sales tax direction" + NotCalculated);
        RuleFor(x => x.TaxObligationCompany).Equal(TaxObligationCompany.Destination)
            .WithMessage("Intercompany sales tax obligation is outside the basic scope.");
        RuleFor(x => x.TaxCurConvPath).Equal(TaxCurConvPath.AccountingCurrency)
            .WithMessage("Sales tax converts through the accounting currency only.");
    }
}
