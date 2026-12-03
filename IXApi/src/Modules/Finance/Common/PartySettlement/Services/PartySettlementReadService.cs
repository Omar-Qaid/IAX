using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.AccountsPayable;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Modules.Finance.Common.PartySettlement;

/// <inheritdoc />
/// <remarks>
/// CustSettlement keeps one row per settled transaction, keyed by <c>SettlementVoucher</c>, with
/// the other side in <c>OffsetRecId</c>. VendSettlement keeps one row per invoice/payment pair,
/// keyed by <c>Voucher</c>, with a positive <c>AmountCur</c> (the invoice, a credit, gives it up and
/// the payment, a debit, takes it). Both are mapped to the same row seen from one transaction, so
/// the shared screens never branch on the subledger. Every query runs under the company filter.
/// </remarks>
public sealed class PartySettlementReadService : IPartySettlementReadService
{
    private const int MaxRows = 2000;
    private readonly IUnitOfWork _unitOfWork;

    public PartySettlementReadService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    private DbContext Db => _unitOfWork.Context;

    public Task<IReadOnlyList<PartySettlementRowDto>> GetSettlementsAsync(
        PartySettlementRole role, string accountNum, PartySettlementQuery query, CancellationToken ct = default)
    {
        var account = (accountNum ?? string.Empty).Trim();
        if (account.Length == 0) return Task.FromResult<IReadOnlyList<PartySettlementRowDto>>(Array.Empty<PartySettlementRowDto>());
        return role == PartySettlementRole.Customer
            ? CustomerSettlementsAsync(account, query, ct)
            : VendorSettlementsAsync(account, query, ct);
    }

    public async Task<IReadOnlyList<PartySettledTransactionDto>?> GetSettledTransactionsAsync(
        PartySettlementRole role, string accountNum, long transRecId, CancellationToken ct = default)
    {
        var account = (accountNum ?? string.Empty).Trim();
        if (account.Length == 0 || transRecId <= 0) return null;
        var trans = await TransactionsAsync(role, new[] { transRecId }, ct);
        if (!trans.TryGetValue(transRecId, out var selected)
            || !string.Equals(selected.AccountNum, account, StringComparison.OrdinalIgnoreCase))
            return null;

        var settlements = await GetSettlementsAsync(role, account, new PartySettlementQuery(transRecId, null, null, false), ct);
        var offsets = await TransactionsAsync(role, settlements.Select(x => x.OffsetRecId).Distinct().ToList(), ct);
        var rows = new List<PartySettledTransactionDto>
        {
            ToSettled(selected, true, selected.LastSettleDate,
                settlements.Sum(x => x.AmountSettledCur), settlements.Sum(x => x.AmountSettledMst)),
        };
        // One row per offset transaction: a settlement and its reversal net out, as in D365.
        foreach (var group in settlements.GroupBy(x => x.OffsetRecId))
        {
            if (!offsets.TryGetValue(group.Key, out var offset)) continue;
            rows.Add(ToSettled(offset, false, group.Max(x => x.SettlementDate),
                -group.Sum(x => x.AmountSettledCur), -group.Sum(x => x.AmountSettledMst)));
        }
        return rows;
    }

    private async Task<IReadOnlyList<PartySettlementRowDto>> CustomerSettlementsAsync(
        string account, PartySettlementQuery query, CancellationToken ct)
    {
        var settlements = Db.Set<CustSettlement>().AsNoTracking().Where(x => x.AccountNum == account);
        if (query.TransRecId is > 0) settlements = settlements.Where(x => x.TransRecId == query.TransRecId);
        if (query.FromDate.HasValue) settlements = settlements.Where(x => x.TransDate >= query.FromDate.Value.Date);
        if (query.ToDate.HasValue) settlements = settlements.Where(x => x.TransDate < query.ToDate.Value.Date.AddDays(1));
        if (query.ReversibleOnly) settlements = settlements.Where(x => x.CanBeReversed == NoYes.Yes);
        var list = await settlements.OrderByDescending(x => x.TransDate).ThenByDescending(x => x.RecId)
            .Take(MaxRows).ToListAsync(ct);

        var trans = await TransactionsAsync(PartySettlementRole.Customer,
            list.SelectMany(x => new[] { x.TransRecId, x.OffsetRecId }).Distinct().ToList(), ct);
        return list.Select(row =>
        {
            trans.TryGetValue(row.TransRecId, out var own);
            trans.TryGetValue(row.OffsetRecId, out var offset);
            return new PartySettlementRowDto(
                row.RecId, row.SettlementVoucher, row.TransDate, row.AccountNum, row.DataAreaId,
                row.TransRecId, own?.Voucher ?? string.Empty, own?.Invoice ?? string.Empty,
                own?.TransType ?? row.TransType.ToString(), own?.TransDate ?? default, row.DueDate,
                own?.CurrencyCode ?? string.Empty, row.SettleAmountCur, row.SettleAmountMst,
                row.UtilizedCashDisc, row.ExchAdjustment,
                row.OffsetRecId, offset?.Voucher ?? row.OffsetTransVoucher, offset?.Invoice ?? string.Empty,
                row.OffsetAccountNum, string.IsNullOrEmpty(row.OffsetCompany) ? row.DataAreaId : row.OffsetCompany,
                offset?.CurrencyCode ?? string.Empty, offset?.AmountCur ?? 0m,
                row.CreatedBy ?? string.Empty, row.CanBeReversed == NoYes.Yes);
        }).ToList();
    }

    private async Task<IReadOnlyList<PartySettlementRowDto>> VendorSettlementsAsync(
        string account, PartySettlementQuery query, CancellationToken ct)
    {
        var settlements = Db.Set<VendSettlement>().AsNoTracking().Where(x => x.AccountNum == account);
        if (query.TransRecId is > 0)
            settlements = settlements.Where(x => x.InvoiceTransRecId == query.TransRecId || x.PaymentTransRecId == query.TransRecId);
        if (query.FromDate.HasValue) settlements = settlements.Where(x => x.TransDate >= query.FromDate.Value.Date);
        if (query.ToDate.HasValue) settlements = settlements.Where(x => x.TransDate < query.ToDate.Value.Date.AddDays(1));
        if (query.ReversibleOnly) settlements = settlements.Where(x => x.CanBeReversed == NoYes.Yes);
        var list = await settlements.OrderByDescending(x => x.TransDate).ThenByDescending(x => x.RecId)
            .Take(MaxRows).ToListAsync(ct);

        var trans = await TransactionsAsync(PartySettlementRole.Vendor,
            list.SelectMany(x => new[] { x.InvoiceTransRecId, x.PaymentTransRecId }).Distinct().ToList(), ct);
        return list.Select(row =>
        {
            // Seen from the invoice unless the caller asked for the payment's own settlements.
            var fromInvoice = query.TransRecId is > 0 ? query.TransRecId == row.InvoiceTransRecId : true;
            var ownId = fromInvoice ? row.InvoiceTransRecId : row.PaymentTransRecId;
            var offsetId = fromInvoice ? row.PaymentTransRecId : row.InvoiceTransRecId;
            var sign = fromInvoice ? -1m : 1m;
            trans.TryGetValue(ownId, out var own);
            trans.TryGetValue(offsetId, out var offset);
            return new PartySettlementRowDto(
                row.RecId, row.Voucher, row.TransDate, row.AccountNum, row.DataAreaId,
                ownId, own?.Voucher ?? string.Empty, own?.Invoice ?? string.Empty,
                own?.TransType ?? string.Empty, own?.TransDate ?? default, row.DueDate,
                own?.CurrencyCode ?? string.Empty, sign * row.AmountCur, sign * row.AmountMst,
                row.UtilizedCashDisc, row.ExchAdjustment,
                offsetId, offset?.Voucher ?? string.Empty, offset?.Invoice ?? string.Empty,
                row.AccountNum, row.DataAreaId,
                offset?.CurrencyCode ?? string.Empty, offset?.AmountCur ?? 0m,
                row.CreatedBy ?? string.Empty, row.CanBeReversed == NoYes.Yes);
        }).ToList();
    }

    private sealed record TransRow(
        long RecId, string AccountNum, string Voucher, string Invoice, string TransType, DateTime TransDate,
        DateTime LastSettleDate, string CurrencyCode, decimal AmountCur, decimal SettleAmountCur,
        string PaymentReference, string Company);

    private async Task<Dictionary<long, TransRow>> TransactionsAsync(
        PartySettlementRole role, IReadOnlyCollection<long> recIds, CancellationToken ct)
    {
        var ids = recIds.Where(id => id > 0).Distinct().ToList();
        if (ids.Count == 0) return new Dictionary<long, TransRow>();
        if (role == PartySettlementRole.Customer)
        {
            var rows = await Db.Set<CustTrans>().AsNoTracking().Where(x => ids.Contains(x.RecId))
                .Select(x => new
                {
                    x.RecId, x.AccountNum, x.Voucher, x.Invoice, x.TransType, x.TransDate, x.LastSettleDate,
                    x.CurrencyCode, x.AmountCur, x.SettleAmountCur, x.PaymReference, x.DataAreaId,
                })
                .ToListAsync(ct);
            return rows.ToDictionary(x => x.RecId, x => new TransRow(
                x.RecId, x.AccountNum, x.Voucher, x.Invoice, x.TransType.ToString(), x.TransDate, x.LastSettleDate,
                x.CurrencyCode, x.AmountCur, x.SettleAmountCur, x.PaymReference, x.DataAreaId));
        }

        var vendor = await Db.Set<VendTrans>().AsNoTracking().Where(x => ids.Contains(x.RecId))
            .Select(x => new
            {
                x.RecId, x.AccountNum, x.Voucher, x.Invoice, x.TransType, x.TransDate, x.Closed,
                x.CurrencyCode, x.AmountCur, x.SettleAmountCur, x.DataAreaId,
            })
            .ToListAsync(ct);
        return vendor.ToDictionary(x => x.RecId, x => new TransRow(
            x.RecId, x.AccountNum, x.Voucher, x.Invoice, x.TransType.ToString(), x.TransDate, x.Closed,
            x.CurrencyCode, x.AmountCur, x.SettleAmountCur, string.Empty, x.DataAreaId));
    }

    private static PartySettledTransactionDto ToSettled(
        TransRow trans, bool selected, DateTime settlementDate, decimal settledCur, decimal settledMst) =>
        new(trans.RecId, selected, trans.Voucher, trans.Invoice, trans.TransType, trans.TransDate,
            settlementDate, trans.CurrencyCode, trans.AmountCur, settledCur, settledMst,
            trans.AmountCur - trans.SettleAmountCur, trans.PaymentReference, trans.Company);
}
