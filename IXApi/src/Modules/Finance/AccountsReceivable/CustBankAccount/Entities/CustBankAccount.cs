using System.ComponentModel.DataAnnotations;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Domain.Entities;

namespace IAX.IXApi.Modules.Finance.Entities;

/// <summary>
/// D365 CustBankAccount: a customer's bank accounts (AccountId unique per customer). Localization
/// (_RU, _LT, _W, _MX, _CH), pager/telex/SMS and exchange-rate reference fields are not stored.
/// </summary>
public class CustBankAccount : Entity<long>
{
    [StringLength(10)] public string AccountId { get; set; } = string.Empty;
    [StringLength(20)] public string CustAccount { get; set; } = string.Empty;
    [StringLength(150)] public new string Name { get; set; } = string.Empty;
    [StringLength(48)] public string AccountNum { get; set; } = string.Empty;
    public BankAccountType BankAccountType { get; set; }
    [StringLength(48)] public string BankIBAN { get; set; } = string.Empty;
    [StringLength(20)] public string SWIFTNo { get; set; } = string.Empty;
    [StringLength(10)] public string BankGroupId { get; set; } = string.Empty;
    public BankCodeType BankCodeType { get; set; }
    [StringLength(11)] public string BankContractAccount { get; set; } = string.Empty;
    [StringLength(3)] public string CurrencyCode { get; set; } = string.Empty;
    [StringLength(10)] public string CustPaymentTextCode { get; set; } = string.Empty;
    [StringLength(255)] public string MsgToBank { get; set; } = string.Empty;
    [StringLength(150)] public string ContactPerson { get; set; } = string.Empty;
    [StringLength(20)] public string Phone { get; set; } = string.Empty;
    [StringLength(10)] public string PhoneLocal { get; set; } = string.Empty;
    [StringLength(20)] public string CellularPhone { get; set; } = string.Empty;
    [StringLength(20)] public string TeleFax { get; set; } = string.Empty;
    [StringLength(80)] public string Email { get; set; } = string.Empty;
    [StringLength(255)] public string URL { get; set; } = string.Empty;
    [StringLength(12)] public string RegistrationNum { get; set; } = string.Empty;
    public long Location { get; set; }
}
