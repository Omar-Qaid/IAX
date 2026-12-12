using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Modules.Finance.Inventory
{
    public interface IInventSettlementService : IBaseService<InventSettlement>
    {
        /// <summary>
        /// The D365 Settlements inquiry of the current company: the settlements of one inventory
        /// transaction, or of one inventory close or recalculation voucher.
        /// </summary>
        Task<IReadOnlyList<InventSettlementInquiryDto>> InquiryAsync(long? transRecId, string? voucher,
            CancellationToken ct);
    }
}
