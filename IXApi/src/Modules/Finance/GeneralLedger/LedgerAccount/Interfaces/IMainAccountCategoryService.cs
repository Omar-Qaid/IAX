using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.LedgerAccount
{
    public interface IMainAccountCategoryService : IBaseService<MainAccountCategory>
    {
        /// <summary>D365 "Link main accounts": every main account of the company, flagged when linked to the category.</summary>
        Task<IReadOnlyList<MainAccountCategoryLinkDto>> GetLinkableMainAccountsAsync(long categoryRecId, CancellationToken ct = default);

        /// <summary>Links exactly the given main accounts to the category; accounts no longer selected lose it.</summary>
        Task<IReadOnlyList<MainAccountCategoryLinkDto>> LinkMainAccountsAsync(long categoryRecId, IReadOnlyCollection<long> mainAccountRecIds, CancellationToken ct = default);

        /// <summary>Refuses a category reference that does not exist, or that is closed when newly assigned.</summary>
        Task EnsureAssignableAsync(int accountCategoryRef, int currentAccountCategoryRef, CancellationToken ct = default);
    }
}
