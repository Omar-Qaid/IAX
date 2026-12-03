using IAX.IXApi.Modules.Finance.Common;

namespace IAX.IXApi.Modules.Finance.CreditLimitManagement;

/// <summary>The D365 credit limit fields of CustParameters, owned by Credit limit management.</summary>
public sealed record CreditLimitParametersDto(
    TypeOfCreditmaxCheck CreditMaxCheck,
    NoYes CreditLimitCheckSales,
    NoYes CreditLimitCheckFreeInvoice,
    NoYes CreditError,
    CreditLineErrorType CreditLineError);

/// <summary>A customer's credit position in the accounting currency.</summary>
public sealed record CustomerCreditDto(
    string AccountNum,
    string Name,
    decimal CreditMax,
    bool MandatoryCreditLimit,
    decimal Balance,
    decimal Exposure,
    decimal? Available,
    TypeOfCreditmaxCheck CheckType);
