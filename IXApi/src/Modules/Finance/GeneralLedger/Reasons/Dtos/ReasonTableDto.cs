using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Contracts;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.Reasons;

public class ReasonTableDto : EntityDto<long>
{
    public string Reason { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public NoYes Ledger { get; set; }
    public NoYes Cust { get; set; }
    public NoYes Vend { get; set; }
    public NoYes Bank { get; set; }
    public NoYes Asset { get; set; }
}
