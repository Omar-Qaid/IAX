using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace IAX.IXApi.Modules.Finance.Foundation.PaymentDays;

public class PaymDayConfiguration : IEntityTypeConfiguration<PaymDay>
{
    public void Configure(EntityTypeBuilder<PaymDay> builder)
    {
        builder.ToTable("PaymDay");
        builder.HasIndex(x => new { x.DataAreaId, x.PaymDayId }).IsUnique();
    }
}

public class PaymDayLineConfiguration : IEntityTypeConfiguration<PaymDayLine>
{
    public void Configure(EntityTypeBuilder<PaymDayLine> builder)
    {
        builder.ToTable("PaymDayLine");
        builder.HasIndex(x => new { x.DataAreaId, x.PaymDayId });
    }
}
