using System.ComponentModel.DataAnnotations;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable;

public sealed class CustomerQuickCreateDto
{
    [Required]
    public string Name { get; set; } = string.Empty;
    public string? NameAlias { get; set; }
    [Required]
    public string CustGroupId { get; set; } = string.Empty;
    public string CurrencyCode { get; set; } = "SAR";
    public string? CustCategory { get; set; }
    public string? PaymTermId { get; set; }
    public string? PaymModeId { get; set; }
    public string? DlvModeId { get; set; }
    public string? TaxGroupId { get; set; }
    public string? VatNum { get; set; }
    public string? CountryRegionId { get; set; }
    public string? Street { get; set; }
    public string? State { get; set; }
    public string? City { get; set; }
    public string? County { get; set; }
    public string? Building { get; set; }
    public string? ZipCode { get; set; }
    public string? BuildingComplement { get; set; }
    public string? PostBox { get; set; }
    public string? Memo { get; set; }
    public string? InvoiceAccount { get; set; }
    /// <summary>D365 CustTable.VendAccount: the vendor a reimbursement transfers credit balances to.</summary>
    public string? VendAccount { get; set; }
    public string? InventSiteId { get; set; }
    public string? InventLocationId { get; set; }
    public string? SalesPoolId { get; set; }
    public int? CashDiscBaseDays { get; set; }
    public int? UseCashDisc { get; set; }
    public int? InclTax { get; set; }
    public int? BlockFloorLimitUseInChannel { get; set; }
    public decimal? PrepaymentValue { get; set; }
    public int? PrePayType { get; set; }
    [Range(typeof(decimal), "0", "79228162514264337593543950335")]
    public decimal? CreditMax { get; set; }
    [Range(0, 1)]
    public int? MandatoryCreditLimit { get; set; }
    [Range(0, 2)]
    public int? Blocked { get; set; }
    [Range(0, 1)]
    public int? CustExcludeCollectionFee { get; set; }
    [Range(0, 1)]
    public int? CustExcludeInterestCharges { get; set; }

}

public sealed class CustomerListDto
{
    public long RecId { get; set; }
    public long Party { get; set; }
    public string AccountNumber { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? NameAr { get; set; }
    public string CustomerGroupId { get; set; } = string.Empty;
    public string CurrencyCode { get; set; } = string.Empty;
    public string CustCategory { get; set; } = string.Empty;
    public string PaymTermId { get; set; } = string.Empty;
    public string PaymModeId { get; set; } = string.Empty;
    public string DlvModeId { get; set; } = string.Empty;
    public string TaxGroupId { get; set; } = string.Empty;
    public string VatNum { get; set; } = string.Empty;
    public string CountryRegionId { get; set; } = string.Empty;
    public string? Memo { get; set; }
    public string SalesPoolId { get; set; } = string.Empty;
    public int CashDiscBaseDays { get; set; }
    public int UseCashDisc { get; set; }
    public int InclTax { get; set; }
    public int BlockFloorLimitUseInChannel { get; set; }
    public decimal PrepaymentValue { get; set; }
    public int PrePayType { get; set; }
    public decimal CreditMax { get; set; }
    public int CollectionLetterCode { get; set; }
    public int MandatoryCreditLimit { get; set; }
    public int Blocked { get; set; }
    public int CustExcludeCollectionFee { get; set; }
    public int CustExcludeInterestCharges { get; set; }

    public string? Phone { get; set; }
    public string InvoiceAccount { get; set; } = string.Empty;
    public string VendAccount { get; set; } = string.Empty;
    public string InventSiteId { get; set; } = string.Empty;
    public string InventLocationId { get; set; } = string.Empty;
    public string Status { get; set; } = "active";
    public DateTime CreatedAt { get; set; }
}

public sealed class CustomerSalesOrderDefaultsDto
{
    public string Address { get; set; } = string.Empty;
    public List<CustomerSalesOrderAddressDto> Addresses { get; set; } = [];
    public List<CustomerSalesOrderContactDto> Contacts { get; set; } = [];
}

public sealed class CustomerSalesOrderAddressDto
{
    public string Id { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public bool Primary { get; set; }
    public string CountryRegionId { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string DistrictName { get; set; } = string.Empty;
    public string Street { get; set; } = string.Empty;
    public string StreetNumber { get; set; } = string.Empty;
    public string ZipCode { get; set; } = string.Empty;
}

public sealed class CustomerSalesOrderContactDto
{
    public string Type { get; set; } = string.Empty;
    public string Number { get; set; } = string.Empty;
    public bool Primary { get; set; }
}
