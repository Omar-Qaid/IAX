using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

public class CredManTableConfiguration : IEntityTypeConfiguration<CredManTable>
{
    public void Configure(EntityTypeBuilder<CredManTable> builder)
    {
        builder.ToTable("CredManTable");
    }
}
