using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.Inventory
{
    public class InventSettlementService : BaseService<InventSettlement>, IInventSettlementService
    {
        private readonly ICompanyExecutionContext? _company;

        public InventSettlementService(IUnitOfWork unitOfWork)
            : this(unitOfWork, NullCurrentUserService.Instance)
        {
        }

        public InventSettlementService(IUnitOfWork unitOfWork, ICurrentUserService currentUserService)
            : base(unitOfWork, currentUserService)
        {
        }

        public InventSettlementService(IUnitOfWork unitOfWork, ICurrentUserService currentUserService,
            ICompanyExecutionContext company)
            : base(unitOfWork, currentUserService)
        {
            _company = company;
        }

        public async Task<IReadOnlyList<InventSettlementInquiryDto>> InquiryAsync(long? transRecId, string? voucher,
            CancellationToken ct)
        {
            var dataAreaId = _company?.GetDataAreaId();
            var settleVoucher = voucher?.Trim() ?? string.Empty;
            // The inquiry is always opened from a transaction or a closing voucher, never for the whole company.
            if (string.IsNullOrWhiteSpace(dataAreaId) || (transRecId is not > 0 && settleVoucher.Length == 0))
                return [];

            var db = _unitOfWork.Context;
            var query = db.Set<InventSettlement>().AsNoTracking().Where(x => x.DataAreaId == dataAreaId);
            query = transRecId is > 0
                ? query.Where(x => x.TransRecId == transRecId)
                : query.Where(x => x.Voucher == settleVoucher);
            var settlements = await query.OrderBy(x => x.TransDate).ThenBy(x => x.RecId).ToListAsync(ct);

            var lotIds = settlements.Select(x => x.InventTransId).Distinct().ToList();
            var origins = (await db.Set<InventTransOrigin>().AsNoTracking()
                    .Where(x => x.DataAreaId == dataAreaId && lotIds.Contains(x.InventTransId))
                    .Select(x => new { x.InventTransId, x.ReferenceCategory, x.ReferenceId })
                    .ToListAsync(ct))
                .GroupBy(x => x.InventTransId)
                .ToDictionary(group => group.Key, group => group.First());

            return settlements.Select(x =>
            {
                origins.TryGetValue(x.InventTransId, out var origin);
                return new InventSettlementInquiryDto
                {
                    RecId = x.RecId,
                    TransRecId = x.TransRecId,
                    ItemId = x.ItemId,
                    ItemGroupId = x.ItemGroupId,
                    InventTransId = x.InventTransId,
                    SettleTransId = x.SettleTransId,
                    Reference = InventTransMapping.ReferenceLabel(origin?.ReferenceCategory),
                    ReferenceNumber = origin?.ReferenceId ?? string.Empty,
                    TransDate = x.TransDate,
                    Voucher = x.Voucher,
                    QtySettled = x.QtySettled,
                    CostAmountSettled = x.CostAmountSettled,
                    CostAmountAdjustment = x.CostAmountAdjustment,
                    SettleType = x.SettleType switch
                    {
                        InventSettleType.FinancialClose => "Financial close",
                        InventSettleType.RecalculationAdjustment => "Recalculation",
                        _ => string.Empty,
                    },
                    SettleModel = x.SettleModel switch
                    {
                        InventModel.FIFO => "FIFO",
                        InventModel.LIFO => "LIFO",
                        InventModel.LIFO_Date => "LIFO date",
                        InventModel.WeightedAvg => "Weighted avg.",
                        InventModel.WeightedAvg_Date => "Weighted avg. date",
                        InventModel.StandardCost => "Standard cost",
                        InventModel.MovingAverage => "Moving average",
                        _ => string.Empty,
                    },
                    BalanceSheetLedgerDimension = x.BalanceSheetLedgerDimension,
                    OperationsLedgerDimension = x.OperationsLedgerDimension,
                    Posted = x.Posted == NoYes.Yes,
                    Cancelled = x.Cancelled == NoYes.Yes,
                };
            }).ToList();
        }
    }
}
