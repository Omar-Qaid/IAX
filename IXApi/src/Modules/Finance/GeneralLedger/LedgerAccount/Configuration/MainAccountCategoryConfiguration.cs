using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.LedgerAccount
{
    /// <summary>D365 MainAccountCategory: one row per category name and per reference ID in a company.</summary>
    public class MainAccountCategoryConfiguration : IEntityTypeConfiguration<MainAccountCategory>
    {
        public void Configure(EntityTypeBuilder<MainAccountCategory> builder)
        {
            builder.ToTable("MainAccountCategory");
            // Rows are soft deleted, so a deleted category name can be used again.
            builder.HasIndex(x => new { x.DataAreaId, x.AccountCategory }).IsUnique().HasFilter("[IsDeleted] = 0");
            // MainAccount.AccountCategoryRef points at this value, so it is unique too.
            builder.HasIndex(x => new { x.DataAreaId, x.AccountCategoryRef }).IsUnique();
        }
    }
}
