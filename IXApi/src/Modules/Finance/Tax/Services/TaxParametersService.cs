using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.Tax;

/// <summary>D365 sales tax parameters: one row per company (Key 0).</summary>
public sealed class TaxParametersService(IUnitOfWork unitOfWork, ICurrentUserService currentUser) : ITaxParametersService
{
    private DbContext Db => unitOfWork.Context;

    /// <summary>The company's sales tax parameters, or null when none are set up (defaults apply).</summary>
    public static Task<TaxParameters?> PeekAsync(DbContext db, string area, CancellationToken ct) =>
        db.Model.FindEntityType(typeof(TaxParameters)) is null
            ? Task.FromResult<TaxParameters?>(null)
            : db.Set<TaxParameters>().AsNoTracking().FirstOrDefaultAsync(x => x.DataAreaId == area && x.Key == 0, ct);

    /// <summary>
    /// D365 TaxCalculationDateType: the date that selects the sales tax rate. Document date applies
    /// when the document has one; otherwise (and for invoice date) the invoice date.
    /// </summary>
    public static async Task<DateTime> RateDateAsync(DbContext db, string area, DateTime invoiceDate, DateTime? documentDate, CancellationToken ct)
    {
        var type = (await PeekAsync(db, area, ct))?.TaxCalculationDateType ?? Common.TaxCalculationDateType.InvoiceDate;
        return type == Common.TaxCalculationDateType.DocumentDate && documentDate is { } d && d != default ? d.Date : invoiceDate.Date;
    }

    public async Task<(TaxParametersDto? Result, string? Error)> GetAsync(CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        return (Map(await PeekAsync(Db, area, ct) ?? new TaxParameters()), null);
    }

    public async Task<(TaxParametersDto? Result, string? Error)> UpdateAsync(TaxParametersDto input, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var validation = new TaxParametersDtoValidator().Validate(input);
        if (!validation.IsValid) return (null, string.Join(" ", validation.Errors.Select(x => x.ErrorMessage)));
        var row = await Db.Set<TaxParameters>().FirstOrDefaultAsync(x => x.DataAreaId == area && x.Key == 0, ct);
        if (row == null) Db.Add(row = new TaxParameters { DataAreaId = area, Key = 0 });
        row.CheckIntersection = input.CheckIntersection;
        row.JournalInclTax = input.JournalInclTax;
        row.TaxCalculationDateType = input.TaxCalculationDateType;
        row.CalculatePrinciple = input.CalculatePrinciple;
        row.ConditionalTax = input.ConditionalTax;
        row.TaxLessCashDisc = input.TaxLessCashDisc;
        row.ReverseOnCashDisc = input.ReverseOnCashDisc;
        row.CashDiscOnInvoice = input.CashDiscOnInvoice;
        row.DelayTaxCalculation = input.DelayTaxCalculation;
        row.TaxOnOverpayment = input.TaxOnOverpayment;
        row.MandatoryTaxDirection = input.MandatoryTaxDirection;
        row.TaxObligationCompany = input.TaxObligationCompany;
        row.TaxCurConvPath = input.TaxCurConvPath;
        await unitOfWork.CompleteAsync(ct);
        return (Map(row), null);
    }

    private static TaxParametersDto Map(TaxParameters x) => new(x.CheckIntersection, x.JournalInclTax,
        x.TaxCalculationDateType, x.CalculatePrinciple, x.ConditionalTax, x.TaxLessCashDisc, x.ReverseOnCashDisc, x.CashDiscOnInvoice,
        x.DelayTaxCalculation, x.TaxOnOverpayment, x.MandatoryTaxDirection, x.TaxObligationCompany, x.TaxCurConvPath);
}
