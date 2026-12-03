using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Domain.Entities;

namespace IAX.IXApi.Modules.Finance.Entities;

/// <summary>
/// D365 TaxParameters (General ledger &gt; Setup &gt; Parameters &gt; Sales tax): the basic fields.
/// Localization (_CZ, _IN, _RU, ...) and electronic reporting format fields are not stored.
/// </summary>
public class TaxParameters : Entity<long>
{
    public int Key { get; set; }
    /// <summary>Warn when an order line's sales tax group and item sales tax group share no code.</summary>
    public NoYes CheckIntersection { get; set; }
    /// <summary>Default "amounts include sales tax" for new journal names.</summary>
    public NoYes JournalInclTax { get; set; }
    public TaxCalculationDateType TaxCalculationDateType { get; set; }
    /// <summary>D365 CalculatePrinciple: the engine calculates per line (D365 'Line').</summary>
    public TaxCalcPrin CalculatePrinciple { get; set; } = TaxCalcPrin.Line;
    public NoYes ConditionalTax { get; set; }
    public NoYes TaxLessCashDisc { get; set; }
    public NoYes ReverseOnCashDisc { get; set; }
    public NoYes CashDiscOnInvoice { get; set; }
    public NoYes DelayTaxCalculation { get; set; }
    public NoYes TaxOnOverpayment { get; set; }
    public NoYes MandatoryTaxDirection { get; set; }
    public TaxObligationCompany TaxObligationCompany { get; set; }
    public TaxCurConvPath TaxCurConvPath { get; set; }
}
