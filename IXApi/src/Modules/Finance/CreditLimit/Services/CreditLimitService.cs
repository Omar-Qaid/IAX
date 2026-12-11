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
public sealed class CreditLimitService(IUnitOfWork unitOfWork, ICurrentUserService currentUser)
    : ICreditLimitService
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

    public async Task<IReadOnlyList<CreditHoldRow>> HoldsAsync(CancellationToken ct)
    {
        var area = RequireCompany();
        return await (from h in Db.Set<CredManTable>().AsNoTracking()
            join c in Db.Set<CustTable>().Where(x => x.DataAreaId == area) on h.CustAccount equals c.AccountNum into customers
            from c in customers.DefaultIfEmpty()
            join p in Db.Set<DirPartyTable>() on c.Party equals p.RecId into parties
            from p in parties.DefaultIfEmpty()
            where h.DataAreaId == area
            orderby h.CredManId
            select new CreditHoldRow(h.RecId, h.CredManId, h.Active, h.ReviewDate, h.SalesId, h.SalesTotal,
                h.DocumentStatus, h.DeliveryDate, h.PaymentTerm, h.CustAccount, p == null ? "" : p.Name,
                h.CredManGroupId, (int)h.CredManReason)).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<CreditAdjustmentRow>> AdjustmentsAsync(CancellationToken ct)
    {
        var area = RequireCompany();
        return await Db.Set<CredManCreditLimitAdjTable>().AsNoTracking().Where(x => x.DataAreaId == area)
            .OrderBy(x => x.JournalId).Select(x => new CreditAdjustmentRow(x.RecId, x.JournalId,
                x.AdjustmentType, x.Description, x.Posted, x.Status)).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<CreditAdjustmentLineRow>> AdjustmentLinesAsync(string journalId, CancellationToken ct)
    {
        var area = RequireCompany();
        var rows = await (from l in Db.Set<CredManCreditLimitAdjTrans>().AsNoTracking()
            join c in Db.Set<CustTable>().Where(x => x.DataAreaId == area) on l.CustAccount equals c.AccountNum into customers
            from c in customers.DefaultIfEmpty()
            join p in Db.Set<DirPartyTable>() on c.Party equals p.RecId into parties
            from p in parties.DefaultIfEmpty()
            where l.DataAreaId == area && l.JournalId == journalId
            select new CreditAdjustmentLineRow(l.RecId, l.JournalId, l.LineNum, l.CustAccount,
                p == null ? "" : p.Name, l.CreditLimitId, l.CreditMax, l.CreditMaxNew, l.ExpiryDate)).ToListAsync(ct);
        return rows.OrderBy(x => x.LineNum).ThenBy(x => x.RecId).ToList();
    }

    public async Task<IReadOnlyList<CreditGroupRow>> GroupsAsync(CancellationToken ct)
    {
        var area = RequireCompany();
        return await Db.Set<CredManGroup>().AsNoTracking().Where(x => x.DataAreaId == area)
            .OrderBy(x => x.GroupId).Select(x => new CreditGroupRow(x.RecId, x.GroupId, x.Name)).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<CreditReasonRow>> ReasonsAsync(CancellationToken ct)
    {
        var area = RequireCompany();
        return await Db.Set<CredManReasonTable>().AsNoTracking().Where(x => x.DataAreaId == area)
            .OrderBy(x => x.ReasonId).Select(x => new CreditReasonRow(x.RecId, x.Type, x.ReasonId, x.Description)).ToListAsync(ct);
    }

    /// <summary>The stored D365 credit management settings, for read-only display.</summary>
    public async Task<CreditManagementSettingsDto> CreditManagementSettingsAsync(CancellationToken ct)
    {
        var area = RequireCompany();
        var p = await Db.Set<CredManParameters>().AsNoTracking().Where(x => x.DataAreaId == area)
            .OrderBy(x => x.Key).FirstOrDefaultAsync(ct) ?? new CredManParameters();
        var checkpoints = await Db.Set<CredManStatusCheckSetup>().AsNoTracking().Where(x => x.DataAreaId == area)
            .OrderBy(x => x.DocumentStatus).Select(x => new CreditCheckpointRow(x.DocumentStatus, x.Proforma, x.GraceDays)).ToListAsync(ct);
        return new CreditManagementSettingsDto(p.AllowEditSalesOrder, p.ReleaseReasonCancel, p.CheckPaymTermIncrease,
            p.CheckCashDiscIncrease, p.ReleaseReasonOrderModified, p.CheckCreditLimitWithPostLoadValidation,
            p.AllowBlankCreditLimitExpiryDate, p.SkipCreditCheckWhenReducingPackingSlip, p.SkipCreditCheckWhenCancelingPackingSlip,
            p.PreventQtyPickAndReleaseToWhs, p.DeleteBlockedLoadLines, p.ReleaseReasonReady,
            p.DaySalesOutstanding1, p.DaySalesOutstanding2, p.AvgBalOneMonth, p.AvgBalTwoMonths,
            p.AvgCreditLimitPercentMonths, p.AvgExposurePercentMonths, p.CreditLimitExchRateType,
            p.CreditLimitAllowManualEditing, p.CredManBypassInventoryReservations, p.RestrictViewToOriginatingCompany, checkpoints);
    }

    private string RequireCompany()
    {
        var area = currentUser.GetDataAreaId();
        return !string.IsNullOrWhiteSpace(area) ? area : throw new ArgumentException("A company must be selected.");
    }

    private static CreditLimitParametersDto Map(CustParameters x) =>
        new(x.CreditMaxCheck, x.CreditLimitCheckSales, x.CreditLimitCheckFreeInvoice, x.CreditError, x.CreditLineError);
}
