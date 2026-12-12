namespace IAX.IXApi.Modules.Finance.GeneralLedger.CurrencyRevaluation;

public interface ILedgerExchAdjService
{
    Task<IReadOnlyList<LedgerExchAdjRow>> ListAsync(CancellationToken ct);
    Task<IReadOnlyList<LedgerExchAdjLine>> PreviewAsync(LedgerExchAdjRequest request, CancellationToken ct);
    /// <summary>Posts the revaluation; null when no balance needed an adjustment.</summary>
    Task<LedgerExchAdjRow?> PostAsync(LedgerExchAdjRequest request, CancellationToken ct);
    Task<LedgerExchAdjRow> ReverseAsync(long recId, DateOnly? postingDate, CancellationToken ct);
    Task<LedgerExchAdjRow> UpdateAsync(long recId, LedgerExchAdjUpdate update, CancellationToken ct);
}
