using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.Inventory;

public sealed class InventClosingQueryService : BaseService<InventClosing>, IInventClosingQueryService
{
    private readonly ICompanyExecutionContext _company;

    public InventClosingQueryService(IUnitOfWork unitOfWork, ICurrentUserService currentUser, ICompanyExecutionContext company)
        : base(unitOfWork, currentUser)
    {
        _company = company;
    }

    public InventClosingQueryService(IUnitOfWork unitOfWork, ICompanyExecutionContext company)
        : this(unitOfWork, new NullCurrentUserService(company), company)
    {
    }

    public async Task<IReadOnlyList<InventClosingRecordDto>> ListAsync(CancellationToken ct)
    {
        var area = RequireCompany();
        var rows = await _unitOfWork.Context.Set<InventClosing>().AsNoTracking()
            .Where(x => x.DataAreaId == area)
            .OrderByDescending(x => x.TransDate).ThenByDescending(x => x.RunNum).ThenByDescending(x => x.RecId)
            .ToListAsync(ct);
        return rows.Select(Map).ToList();
    }

    public async Task<InventClosingRecordDto?> GetAsync(long recId, CancellationToken ct)
    {
        var area = RequireCompany();
        var row = await _unitOfWork.Context.Set<InventClosing>().AsNoTracking()
            .FirstOrDefaultAsync(x => x.DataAreaId == area && x.RecId == recId, ct);
        return row is null ? null : Map(row);
    }

    private static InventClosingRecordDto Map(InventClosing row) => new()
    {
        RecId = row.RecId, TransDate = row.TransDate, Executed = row.Executed,
        Voucher = row.Voucher, PeriodCode = row.PeriodCode, RunNum = row.RunNum,
        ScopeItemId = row.ScopeItemId,
        AdjustmentType = row.AdjustmentType, InventCostStatus = row.InventCostStatus,
        Cancellation = row.Cancellation == NoYes.Yes,
        CancelClosing = row.CancelClosing == NoYes.Yes,
        RunRecalculation = row.RunRecalculation == NoYes.Yes, Notes = row.Notes,
        Active = row.Active == NoYes.Yes
    };

    private string RequireCompany() => _company.GetDataAreaId()
        ?? throw new InvalidOperationException("A company must be selected.");

    private sealed class NullCurrentUserService(ICompanyExecutionContext company) : ICurrentUserService
    {
        public string GetCurrentUserId() => string.Empty;
        public string GetOwnerAccountId() => string.Empty;
        public string GetDataAreaId() => company.GetDataAreaId();
    }
}
