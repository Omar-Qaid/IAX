using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.LedgerAccount
{
    /// <summary>
    /// D365 General ledger &gt; Chart of accounts &gt; Accounts &gt; Main account categories.
    /// Rules: the reference ID is system-generated (user categories start at 1001) and never changes;
    /// the category name is unique; a closed category cannot be linked to main accounts; a category
    /// that main accounts use, or a default category (reference below 1001), cannot be deleted.
    /// </summary>
    public class MainAccountCategoryService : BaseService<MainAccountCategory>, IMainAccountCategoryService
    {
        /// <summary>D365: user-defined main account categories have reference IDs of 1001 and up.</summary>
        public const int FirstUserDefinedReference = 1001;

        public MainAccountCategoryService(IUnitOfWork unitOfWork, ICurrentUserService currentUser) : base(unitOfWork, currentUser)
        {
        }

        public MainAccountCategoryService(IUnitOfWork unitOfWork) : this(unitOfWork, NullCurrentUserService.Instance)
        {
        }

        private DbSet<MainAccountCategory> Categories => _unitOfWork.Context.Set<MainAccountCategory>();
        private DbSet<MainAccount> MainAccounts => _unitOfWork.Context.Set<MainAccount>();

        protected override async Task OnBeforeAddAsync(MainAccountCategory entity, CancellationToken ct)
        {
            var area = string.IsNullOrWhiteSpace(entity.DataAreaId) ? _currentUser.GetDataAreaId() : entity.DataAreaId;
            if (string.IsNullOrWhiteSpace(area)) throw new InvalidOperationException("A company must be selected.");
            entity.DataAreaId = area;
            Normalize(entity);
            await EnsureUniqueNameAsync(entity, ct);

            // Deleted rows keep their reference so that it is never handed out twice.
            var highest = await Categories.IgnoreQueryFilters().AsNoTracking()
                .Where(x => x.DataAreaId == area)
                .MaxAsync(x => (int?)x.AccountCategoryRef, ct) ?? 0;
            entity.AccountCategoryRef = Math.Max(highest + 1, FirstUserDefinedReference);
            if (entity.AccountCategoryDisplayOrder <= 0) entity.AccountCategoryDisplayOrder = entity.AccountCategoryRef;
        }

        public override async Task<MainAccountCategory> UpdateAsync(MainAccountCategory entity, CancellationToken ct = default)
        {
            var current = await Categories.AsNoTracking().SingleOrDefaultAsync(x => x.RecId == entity.RecId, ct)
                ?? throw new KeyNotFoundException("Main account category was not found.");
            entity.DataAreaId = current.DataAreaId;
            entity.AccountCategoryRef = current.AccountCategoryRef; // Reference ID is read-only.
            if (entity.AccountCategoryDisplayOrder <= 0) entity.AccountCategoryDisplayOrder = current.AccountCategoryDisplayOrder;
            Normalize(entity);
            await EnsureUniqueNameAsync(entity, ct);
            return await base.UpdateAsync(entity, ct);
        }

        public override async Task RemoveAsync(MainAccountCategory entity, CancellationToken ct = default)
        {
            if (entity.AccountCategoryRef < FirstUserDefinedReference)
                throw new ArgumentException($"Main account category '{entity.AccountCategory}' is a default category and cannot be deleted. Close it instead.");
            var used = await MainAccounts.AsNoTracking()
                .Where(x => x.AccountCategoryRef == entity.AccountCategoryRef)
                .OrderBy(x => x.MainAccountId)
                .Select(x => x.MainAccountId)
                .Take(6)
                .ToListAsync(ct);
            if (used.Count > 0)
                throw new ArgumentException(
                    $"Main account category '{entity.AccountCategory}' is used by main accounts {FormatList(used)} and cannot be deleted.");
            await base.RemoveAsync(entity, ct);
        }

        public async Task<IReadOnlyList<MainAccountCategoryLinkDto>> GetLinkableMainAccountsAsync(long categoryRecId, CancellationToken ct = default)
        {
            var category = await GetCategoryAsync(categoryRecId, ct);
            return await LoadLinksAsync(category, ct);
        }

        public async Task<IReadOnlyList<MainAccountCategoryLinkDto>> LinkMainAccountsAsync(
            long categoryRecId, IReadOnlyCollection<long> mainAccountRecIds, CancellationToken ct = default)
        {
            var category = await GetCategoryAsync(categoryRecId, ct);
            if (category.Closed == NoYes.Yes)
                throw new ArgumentException($"Main account category '{category.AccountCategory}' is closed and cannot be linked to main accounts.");

            var selected = mainAccountRecIds.Distinct().ToHashSet();
            var accounts = await MainAccounts
                .Where(x => selected.Contains(x.RecId) || x.AccountCategoryRef == category.AccountCategoryRef)
                .ToListAsync(ct);
            var missing = selected.Except(accounts.Select(x => x.RecId)).ToList();
            if (missing.Count > 0)
                throw new KeyNotFoundException("One or more main accounts were not found in the selected company.");

            foreach (var account in accounts)
            {
                var target = selected.Contains(account.RecId) ? category.AccountCategoryRef : 0;
                // Clearing only touches accounts that were linked to this category.
                if (target == 0 && account.AccountCategoryRef != category.AccountCategoryRef) continue;
                account.AccountCategoryRef = target;
            }
            await _unitOfWork.CompleteAsync(ct);
            return await LoadLinksAsync(category, ct);
        }

        public Task EnsureAssignableAsync(int accountCategoryRef, int currentAccountCategoryRef, CancellationToken ct = default)
            => EnsureAssignableAsync(_unitOfWork.Context, accountCategoryRef, currentAccountCategoryRef, ct);

        /// <summary>
        /// The one check used wherever a main account gets a category: the reference must exist in the
        /// company, and a closed category cannot be newly assigned (an account keeps one it already had).
        /// </summary>
        internal static async Task EnsureAssignableAsync(DbContext context, int accountCategoryRef, int currentAccountCategoryRef, CancellationToken ct)
        {
            if (accountCategoryRef == 0) return;
            var category = await context.Set<MainAccountCategory>().AsNoTracking()
                .SingleOrDefaultAsync(x => x.AccountCategoryRef == accountCategoryRef, ct)
                ?? throw new ArgumentException($"Main account category reference {accountCategoryRef} does not exist in the selected company.");
            if (category.Closed == NoYes.Yes && accountCategoryRef != currentAccountCategoryRef)
                throw new ArgumentException($"Main account category '{category.AccountCategory}' is closed and cannot be linked to main accounts.");
        }

        private async Task<MainAccountCategory> GetCategoryAsync(long recId, CancellationToken ct) =>
            await Categories.AsNoTracking().SingleOrDefaultAsync(x => x.RecId == recId, ct)
                ?? throw new KeyNotFoundException("Main account category was not found.");

        private async Task<IReadOnlyList<MainAccountCategoryLinkDto>> LoadLinksAsync(MainAccountCategory category, CancellationToken ct)
        {
            var names = await Categories.AsNoTracking()
                .ToDictionaryAsync(x => x.AccountCategoryRef, x => x.AccountCategory, ct);
            var accounts = await MainAccounts.AsNoTracking()
                .OrderBy(x => x.MainAccountId)
                .Select(x => new { x.RecId, x.MainAccountId, x.Name, x.Type, x.AccountCategoryRef })
                .ToListAsync(ct);
            return accounts.Select(x => new MainAccountCategoryLinkDto(
                    x.RecId, x.MainAccountId, x.Name, x.Type, x.AccountCategoryRef,
                    names.TryGetValue(x.AccountCategoryRef, out var name) ? name : null,
                    x.AccountCategoryRef == category.AccountCategoryRef))
                .ToList();
        }

        private async Task EnsureUniqueNameAsync(MainAccountCategory entity, CancellationToken ct)
        {
            if (await Categories.IgnoreQueryFilters().AsNoTracking()
                .AnyAsync(x => x.DataAreaId == entity.DataAreaId && x.AccountCategory == entity.AccountCategory
                    && x.RecId != entity.RecId && !x.IsDeleted, ct))
                throw new ArgumentException($"Main account category '{entity.AccountCategory}' already exists.");
        }

        private static void Normalize(MainAccountCategory entity)
        {
            entity.AccountCategory = entity.AccountCategory.Trim();
            entity.Description = entity.Description.Trim();
        }

        private static string FormatList(IReadOnlyList<string> values) =>
            values.Count > 5 ? string.Join(", ", values.Take(5)) + ", ..." : string.Join(", ", values);
    }
}
