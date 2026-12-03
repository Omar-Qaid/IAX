using IAX.IXApi.Modules.Finance.Common.PartySettlement;

namespace IAX.IXApi.Modules.Finance.Common.PartyAging;

/// <summary>Which date of an open transaction decides its aging period.</summary>
public enum PartyAgingCriteria
{
    TransactionDate = 0,
    DueDate = 1
}

/// <summary>
/// D365 CustVendAgingStatistics for one account, in the accounting currency. Open invoices raise the
/// balance owed (positive) and open payments and credits lower it (negative), for both roles.
/// </summary>
public sealed record PartyAgingDto(
    string AccountNum,
    string Name,
    DateTime AsOfDate,
    PartyAgingCriteria Criteria,
    string AgingPeriodDefinition,
    IReadOnlyList<PartyAgingPeriodDto> Periods,
    PartyAgingPeriodDto Total);

/// <summary>
/// One aging period. Period is the period's label (Current, 30, 60, 90, 120, 120+). StartDate is null
/// for the oldest period and EndDate is null for Current, which also holds later dates.
/// </summary>
public sealed record PartyAgingPeriodDto(
    string Period,
    DateTime? StartDate,
    DateTime? EndDate,
    decimal OpenInvoices,
    decimal OpenPayments,
    decimal Balance);

public interface IPartyAgingService
{
    Task<PartyAgingDto?> GetAsync(PartySettlementRole role, string accountNum, DateTime asOfDate,
        PartyAgingCriteria criteria, CancellationToken ct);
}
