using IAX.IXApi.Modules.Finance.Common;

namespace IAX.IXApi.Modules.Finance.Tax;

public sealed record TaxParametersDto(
    NoYes CheckIntersection,
    NoYes JournalInclTax,
    TaxCalculationDateType TaxCalculationDateType,
    TaxCalcPrin CalculatePrinciple,
    NoYes ConditionalTax,
    NoYes TaxLessCashDisc,
    NoYes ReverseOnCashDisc,
    NoYes CashDiscOnInvoice,
    NoYes DelayTaxCalculation,
    NoYes TaxOnOverpayment,
    NoYes MandatoryTaxDirection,
    TaxObligationCompany TaxObligationCompany,
    TaxCurConvPath TaxCurConvPath);
