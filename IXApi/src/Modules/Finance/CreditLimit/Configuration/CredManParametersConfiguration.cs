using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

public class CredManParametersConfiguration : IEntityTypeConfiguration<CredManParameters>
{
    public void Configure(EntityTypeBuilder<CredManParameters> builder)
    {
        builder.ToTable("CredManParameters");
    }
}
