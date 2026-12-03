using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.Reasons;

public class ReasonTableConfiguration : IEntityTypeConfiguration<ReasonTable>
{
    public void Configure(EntityTypeBuilder<ReasonTable> builder)
    {
        builder.ToTable("ReasonTable");
        builder.HasIndex(x => new { x.DataAreaId, x.Reason }).IsUnique();
    }
}
