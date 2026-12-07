using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace IAX.IXApi.Modules.Finance.Foundation.Markup.Configuration
{
    public class MarkupGroupConfiguration : IEntityTypeConfiguration<MarkupGroup>
    {
        public void Configure(EntityTypeBuilder<MarkupGroup> builder)
        {
            builder.ToTable("MarkupGroup");
            builder.Property(x => x.GroupId).IsRequired().HasMaxLength(FieldLengths.MarkupGroup);
            builder.Property(x => x.Txt).HasMaxLength(FieldLengths.Txt);
            // D365 MarkupGroup key: module and group, per legal entity.
            builder.HasIndex(x => new { x.DataAreaId, x.ModuleType, x.GroupId }).IsUnique();
        }
    }
}
