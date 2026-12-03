using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable;

public class CustBankAccountConfiguration : IEntityTypeConfiguration<CustBankAccount>
{
    public void Configure(EntityTypeBuilder<CustBankAccount> builder)
    {
        builder.ToTable("CustBankAccount");
        builder.HasIndex(x => new { x.DataAreaId, x.CustAccount, x.AccountId }).IsUnique();
    }
}
