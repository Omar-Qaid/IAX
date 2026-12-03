using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

public class CredManStatusCheckSetupConfiguration : IEntityTypeConfiguration<CredManStatusCheckSetup>
{
    public void Configure(EntityTypeBuilder<CredManStatusCheckSetup> builder)
    {
        builder.ToTable("CredManStatusCheckSetup");
    }
}
