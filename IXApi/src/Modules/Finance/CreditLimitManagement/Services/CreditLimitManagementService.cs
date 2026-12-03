using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

/// <summary>
/// Credit limit management: the company's credit limit parameters (stored in D365 CustParameters)
/// and each customer's credit position. The check itself is <see cref="CreditLimitCheck"/>.
/// </summary>
public sealed class CreditLimitManagementService(IUnitOfWork unitOfWork, ICurrentUserService currentUser)
    : ICreditLimitManagementService
{
    private DbContext Db => unitOfWork.Context;

    public async Task<(CreditLimitParametersDto? Result, string? Error)> GetParametersAsync(CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var row = await Db.Set<CustParameters>().AsNoTracking().Where(x => x.DataAreaId == area)
            .OrderBy(x => x.Key).FirstOrDefaultAsync(ct) ?? new CustParameters();
        return (Map(row), null);
    }

    public async Task<(CreditLimitParametersDto? Result, string? Error)> UpdateParametersAsync(CreditLimitParametersDto input, CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var validation = new CreditLimitParametersDtoValidator().Validate(input);
        if (!validation.IsValid) return (null, string.Join(" ", validation.Errors.Select(x => x.ErrorMessage)));
        var row = await Db.Set<CustParameters>().Where(x => x.DataAreaId == area).OrderBy(x => x.Key).FirstOrDefaultAsync(ct);
        if (row == null)
            return (null, "Accounts receivable parameters are not set up for this company.");
        row.CreditMaxCheck = input.CreditMaxCheck;
        row.CreditLimitCheckSales = input.CreditLimitCheckSales;
        row.CreditLimitCheckFreeInvoice = input.CreditLimitCheckFreeInvoice;
        row.CreditError = input.CreditError;
        row.CreditLineError = input.CreditLineError;
        await unitOfWork.CompleteAsync(ct);
        return (Map(row), null);
    }

    public async Task<(IReadOnlyList<CustomerCreditDto>? Result, string? Error)> CustomersAsync(CancellationToken ct)
    {
        var area = currentUser.GetDataAreaId();
        if (string.IsNullOrWhiteSpace(area)) return (null, "A company must be selected.");
        var mode = await Db.Set<CustParameters>().AsNoTracking().Where(x => x.DataAreaId == area)
            .OrderBy(x => x.Key).Select(x => (TypeOfCreditmaxCheck?)x.CreditMaxCheck).FirstOrDefaultAsync(ct) ?? TypeOfCreditmaxCheck.None;
        var customers = await (from c in Db.Set<CustTable>().AsNoTracking()
                               join p in Db.Set<DirPartyTable>().AsNoTracking() on c.Party equals p.RecId into parties
                               from p in parties.DefaultIfEmpty()
                               where c.DataAreaId == area
                               orderby c.AccountNum
                               select new { c.AccountNum, Name = p != null ? p.Name : string.Empty, c.CreditMax, c.MandatoryCreditLimit })
            .ToListAsync(ct);
        var check = new CreditLimitCheck(Db);
        var result = new List<CustomerCreditDto>();
        foreach (var c in customers)
        {
            var balance = await check.ExposureAsync(area, c.AccountNum, TypeOfCreditmaxCheck.Balance, DateTime.UtcNow.Date, ct);
            decimal exposure;
            try { exposure = await check.ExposureAsync(area, c.AccountNum, mode, DateTime.UtcNow.Date, ct); }
            catch (SubledgerPostingException ex) { return (null, ex.Message); }
            var limited = c.CreditMax > 0m || c.MandatoryCreditLimit == NoYes.Yes;
            result.Add(new CustomerCreditDto(c.AccountNum, c.Name, c.CreditMax, c.MandatoryCreditLimit == NoYes.Yes,
                balance, exposure, limited ? c.CreditMax - exposure : null, mode));
        }
        return (result, null);
    }

    private static CreditLimitParametersDto Map(CustParameters x) =>
        new(x.CreditMaxCheck, x.CreditLimitCheckSales, x.CreditLimitCheckFreeInvoice, x.CreditError, x.CreditLineError);
}
