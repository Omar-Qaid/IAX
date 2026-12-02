using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Foundation.Currency;
using Xunit;

namespace IAX.IXApi.Tests;

/// <summary>
/// Currency rounding rules: only those equal to the implemented 0.01 Ordinary rounding are
/// accepted; other rules and the localization line rounding are refused by name.
/// </summary>
public class CurrencyRoundingValidationTests
{
    private static CurrencyDto Valid() => new() { CurrencyCode = "SAR", CurrencyCodeIso = "SAR", RoundOffSales = 0.01m, RoundOffPurch = 0.01m, RoundingPrecision = 0.01m };

    [Fact]
    public void Default_and_zero_rules_are_accepted()
    {
        Assert.True(new CurrencyDtoValidator().Validate(Valid()).IsValid);
        var zero = Valid(); zero.RoundOffSales = 0; zero.RoundOffPurch = 0;
        Assert.True(new CurrencyDtoValidator().Validate(zero).IsValid);
    }

    [Fact]
    public void Unimplemented_rounding_is_refused_by_name()
    {
        var a = Valid(); a.RoundOffSales = 1m;
        Assert.Contains(new CurrencyDtoValidator().Validate(a).Errors, e => e.ErrorMessage.StartsWith("Sales order rounding"));
        var b = Valid(); b.RoundOffTypePurch = RoundOffType.RoundUp;
        Assert.Contains(new CurrencyDtoValidator().Validate(b).Errors, e => e.ErrorMessage.StartsWith("Purchase order rounding method"));
        var c = Valid(); c.LtmRoundOffLineAmount = 0.05m;
        Assert.Contains(new CurrencyDtoValidator().Validate(c).Errors, e => e.ErrorMessage.Contains("localization"));
    }
}
