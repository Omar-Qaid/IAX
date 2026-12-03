using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Contracts;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable;

public class CustBankAccountDto : EntityDto<long>
{
    public string AccountId { get; set; } = string.Empty;
    public string CustAccount { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string AccountNum { get; set; } = string.Empty;
    public BankAccountType BankAccountType { get; set; }
    public string BankIBAN { get; set; } = string.Empty;
    public string SWIFTNo { get; set; } = string.Empty;
    public string BankGroupId { get; set; } = string.Empty;
    public BankCodeType BankCodeType { get; set; }
    public string BankContractAccount { get; set; } = string.Empty;
    public string CurrencyCode { get; set; } = string.Empty;
    public string CustPaymentTextCode { get; set; } = string.Empty;
    public string MsgToBank { get; set; } = string.Empty;
    public string ContactPerson { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string PhoneLocal { get; set; } = string.Empty;
    public string CellularPhone { get; set; } = string.Empty;
    public string TeleFax { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string URL { get; set; } = string.Empty;
    public string RegistrationNum { get; set; } = string.Empty;
}
