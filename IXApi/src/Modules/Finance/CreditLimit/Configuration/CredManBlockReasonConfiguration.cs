using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

public class CredManBlockReasonConfiguration : IEntityTypeConfiguration<CredManBlockReason>
{
    public void Configure(EntityTypeBuilder<CredManBlockReason> builder)
    {
        builder.ToTable("CredManBlockReason");
    }
}
