using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace IAX.IXApi.Modules.Finance.Tax;

public class TaxParametersConfiguration : IEntityTypeConfiguration<TaxParameters>
{
    public void Configure(EntityTypeBuilder<TaxParameters> builder)
    {
        builder.ToTable("TaxParameters");
        builder.HasIndex(x => new { x.DataAreaId, x.Key }).IsUnique();
    }
}
