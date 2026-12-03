using System;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Contracts;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable
{
    public record CustTransInquiryRow(long RecId, string Voucher, string TransactionType, DateTime TransDate, string Invoice, string Description, decimal AmountCur, decimal BalanceCur, string CurrencyCode, decimal AmountMst, decimal BalanceMst, string? Department, string? CostCenter, string? WorkerId);

    /// <summary>One CustTrans row of the global transactions inquiry, with the legal entity and account it was posted to.</summary>
    public record CustGlobalTransRow(long RecId, string DataAreaId, string AccountNum, string Voucher, string TransactionType, DateTime TransDate, string Invoice, string Description, decimal AmountCur, decimal BalanceCur, string CurrencyCode, decimal AmountMst, decimal BalanceMst, string? Department, string? CostCenter);

    /// <summary>
    /// The customer's transactions in every legal entity where its party has a customer account.
    /// <c>Companies</c> lists the legal entities the user may read; <c>Rows</c> holds the selected ones.
    /// </summary>
    public record CustGlobalTransactionsDto(List<string> Companies, List<string> SelectedCompanies, List<CustGlobalTransRow> Rows);

    public class CustTransDto : EntityDto<long>
    {
    }
}

