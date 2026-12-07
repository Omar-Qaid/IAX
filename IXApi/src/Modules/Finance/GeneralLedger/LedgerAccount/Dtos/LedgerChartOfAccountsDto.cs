using System.ComponentModel.DataAnnotations;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Contracts;

namespace IAX.IXApi.Modules.Finance.GeneralLedger
{
    public class LedgerChartOfAccountsDto : EntityDto<long>
    {
        [StringLength(FieldLengths.Name)]
        public string Name { get; set; } = string.Empty;
        [StringLength(FieldLengths.Description)]
        public string Description { get; set; } = string.Empty;
        /// <summary>D365 Main account mask: '#' is a digit, '&amp;' a letter, other characters are literal.</summary>
        [StringLength(FieldLengths.MainAccountFormatMask)]
        public string MainAccountFormatMask { get; set; } = string.Empty;
    }
}
