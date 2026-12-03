using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

public class CredManCreditLimitAdjTableConfiguration : IEntityTypeConfiguration<CredManCreditLimitAdjTable>
{
    public void Configure(EntityTypeBuilder<CredManCreditLimitAdjTable> builder)
    {
        builder.ToTable("CredManCreditLimitAdjTable");
    }
}
