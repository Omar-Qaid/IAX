using System.ComponentModel.DataAnnotations;
using IAX.IXApi.Modules.Finance.Common;

namespace IAX.IXApi.Modules.Finance.Entities
{
    /// <summary>
    /// D365 MarkupGroup: charges groups per module. A customer, vendor or item names its charges
    /// group, and automatic charges can be set up for the group instead of for each account or item.
    /// </summary>
    public class MarkupGroup : Entity<long>
    {
        /// <summary>Customer, Vendor or Inventory (item charge groups).</summary>
        public MarkupModuleType ModuleType { get; set; }

        [Required]
        [StringLength(FieldLengths.MarkupGroup)]
        public string GroupId { get; set; } = string.Empty;

        [StringLength(FieldLengths.Txt)]
        public string Txt { get; set; } = string.Empty;
    }
}
