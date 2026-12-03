using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

public class CredManReasonTableConfiguration : IEntityTypeConfiguration<CredManReasonTable>
{
    public void Configure(EntityTypeBuilder<CredManReasonTable> builder)
    {
        builder.ToTable("CredManReasonTable");
    }
}
