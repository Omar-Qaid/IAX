using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.CurrencyRevaluation;

public sealed class LedgerExchAdjConfiguration : IEntityTypeConfiguration<LedgerExchAdj>
{
    public void Configure(EntityTypeBuilder<LedgerExchAdj> builder)
    {
        builder.ToTable("LedgerExchAdj");
        builder.Property(x => x.DataAreaId).HasMaxLength(10).IsRequired();
        builder.Property(x => x.FromDate).HasColumnType("date");
        builder.Property(x => x.ToDate).HasColumnType("date");
        builder.Property(x => x.DateOfRate).HasColumnType("date");
        builder.Property(x => x.Currencies).HasMaxLength(500);
        builder.Property(x => x.Voucher).HasMaxLength(40);
        builder.Property(x => x.ReversalVoucher).HasMaxLength(40);
        builder.Property(x => x.Notes).HasMaxLength(1000);
        builder.HasIndex(x => new { x.DataAreaId, x.ProcessDateTime });
    }
}
