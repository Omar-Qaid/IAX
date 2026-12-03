using IAX.IXApi.Modules.Finance.Common.PartySettlement;

namespace IAX.IXApi.Modules.Finance.Common.PartyStatistics;

/// <summary>
/// D365 CustStatistics / vendor statistics for one account, in the accounting currency. Invoices are
/// transactions that carry an invoice number; payments are Payment transactions.
/// </summary>
public sealed record PartyStatisticsDto(
    string AccountNum,
    string Name,
    DateTime? LastInvoiceDate,
    string LastInvoice,
    decimal LastInvoiceAmount,
    DateTime? LastPaymentDate,
    string LastPaymentNumber,
    decimal LastPaymentAmount,
    DateTime? Created,
    DateTime? Modified,
    decimal HighestBalance,
    decimal AverageInvoice,
    IReadOnlyList<PartyStatisticsPeriodDto> Periods);

/// <summary>
/// One row of Period statistics: CurrentMonth, LastMonth, YearToDate, LastYear or Total. StartDate is
/// null for Total. DaysPayments is the average number of days between an invoice and the date it was
/// fully settled, over the invoices of the period that are settled.
/// </summary>
public sealed record PartyStatisticsPeriodDto(
    string Period,
    DateTime? StartDate,
    DateTime EndDate,
    int Invoices,
    decimal InvoiceTotal,
    int Payments,
    decimal PaymentTotal,
    int DaysPayments);

public interface IPartyStatisticsService
{
    /// <summary>Statistics of a customer or vendor in the selected company, or null when not found.</summary>
    Task<PartyStatisticsDto?> GetAsync(PartySettlementRole role, string accountNum, DateTime today, CancellationToken ct);
}
