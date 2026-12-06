using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Contracts;

namespace IAX.IXApi.Modules.Finance.GeneralLedger
{
    public class MainAccountCategoryDto : EntityDto<long>
    {
        public int AccountCategoryRef { get; set; }
        public string AccountCategory { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        /// <summary>D365 Reference ID: assigned by the system (1001 and up), read-only for the user.</summary>
        public int AccountCategoryRef { get; set; }
        public int AccountCategoryDisplayOrder { get; set; }
        public MainAccountType AccountType { get; set; }
        public NoYes Closed { get; set; }
    }

    /// <summary>One main account in the D365 "Link main accounts" list of a category.</summary>
    public sealed record MainAccountCategoryLinkDto(
        long RecId,
        string MainAccountId,
        string Name,
        MainAccountType Type,
        int AccountCategoryRef,
        string? AccountCategory,
        bool Linked);

    /// <summary>The main accounts that should be linked to the category after saving.</summary>
    public sealed class MainAccountCategoryLinkRequest
    {
        public List<long> MainAccountRecIds { get; set; } = new();
    }
}
