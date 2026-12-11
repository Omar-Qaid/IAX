using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.LedgerAccount
{
    /// <summary>
    /// D365 General ledger &gt; Chart of accounts &gt; Accounts &gt; Chart of accounts (LedgerChartOfAccounts).
    /// Rules: the chart name is unique; the optional main account mask uses '#' for a digit and '&amp;'
    /// for a letter, any other character being literal, and new main accounts of the chart must match
    /// it; a chart that a ledger uses or that holds main accounts cannot be deleted.
    /// </summary>
    public class LedgerChartOfAccountsService : BaseService<LedgerChartOfAccounts>, ILedgerChartOfAccountsService
    {
        public LedgerChartOfAccountsService(IUnitOfWork unitOfWork, ICurrentUserService currentUser) : base(unitOfWork, currentUser)
        {
        }

        public LedgerChartOfAccountsService(IUnitOfWork unitOfWork) : this(unitOfWork, NullCurrentUserService.Instance)
        {
        }

        private DbSet<LedgerChartOfAccounts> Charts => _unitOfWork.Context.Set<LedgerChartOfAccounts>();

        protected override async Task OnBeforeAddAsync(LedgerChartOfAccounts entity, CancellationToken ct)
        {
            var area = string.IsNullOrWhiteSpace(entity.DataAreaId) ? _currentUser.GetDataAreaId() : entity.DataAreaId;
            if (string.IsNullOrWhiteSpace(area)) throw new InvalidOperationException("A company must be selected.");
            entity.DataAreaId = area;
            Normalize(entity);
            await EnsureUniqueNameAsync(entity, ct);
        }

        public override async Task<LedgerChartOfAccounts> UpdateAsync(LedgerChartOfAccounts entity, CancellationToken ct = default)
        {
            var current = await Charts.AsNoTracking().SingleOrDefaultAsync(x => x.RecId == entity.RecId, ct)
                ?? throw new KeyNotFoundException("Chart of accounts was not found.");
            entity.DataAreaId = current.DataAreaId;
            Normalize(entity);
            await EnsureUniqueNameAsync(entity, ct);
            return await base.UpdateAsync(entity, ct);
        }

        public override async Task RemoveAsync(LedgerChartOfAccounts entity, CancellationToken ct = default)
        {
            var db = _unitOfWork.Context;
            if (await db.Set<IAX.IXApi.Modules.Finance.Entities.Ledger>().IgnoreQueryFilters().AsNoTracking()
                    .AnyAsync(x => x.ChartOfAccounts == entity.RecId && !x.IsDeleted, ct))
                throw new ArgumentException($"Chart of accounts '{entity.Name}' is used by a ledger and cannot be deleted.");
            if (await db.Set<MainAccount>().IgnoreQueryFilters().AsNoTracking()
                    .AnyAsync(x => x.LedgerChartOfAccounts == entity.RecId && !x.IsDeleted, ct))
                throw new ArgumentException($"Chart of accounts '{entity.Name}' has main accounts and cannot be deleted.");
            await base.RemoveAsync(entity, ct);
        }

        /// <summary>
        /// D365 main account mask: '#' matches a digit, '&amp;' a letter, any other character itself.
        /// An empty mask accepts every value.
        /// </summary>
        public static bool MatchesMask(string value, string? mask)
        {
            if (string.IsNullOrEmpty(mask)) return true;
            if (value.Length != mask.Length) return false;
            for (var i = 0; i < mask.Length; i++)
            {
                var ok = mask[i] switch
                {
                    '#' => char.IsDigit(value[i]),
                    '&' => char.IsLetter(value[i]),
                    _ => char.ToUpperInvariant(value[i]) == char.ToUpperInvariant(mask[i]),
                };
                if (!ok) return false;
            }
            return true;
        }

        private static void Normalize(LedgerChartOfAccounts entity)
        {
            entity.Name = (entity.Name ?? string.Empty).Trim();
            entity.Description = (entity.Description ?? string.Empty).Trim();
            entity.MainAccountFormatMask = (entity.MainAccountFormatMask ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(entity.Name)) throw new ArgumentException("Chart of accounts is required.");
        }

        private async Task EnsureUniqueNameAsync(LedgerChartOfAccounts entity, CancellationToken ct)
        {
            if (await Charts.IgnoreQueryFilters().AsNoTracking()
                    .AnyAsync(x => x.DataAreaId == entity.DataAreaId && x.Name == entity.Name
                        && x.RecId != entity.RecId && !x.IsDeleted, ct))
                throw new ArgumentException($"Chart of accounts '{entity.Name}' already exists.");
        }
    }
}
