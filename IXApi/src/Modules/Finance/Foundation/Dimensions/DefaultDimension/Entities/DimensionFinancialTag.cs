using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using IAX.IXApi.Modules.Finance.Common;

namespace IAX.IXApi.Modules.Finance.Entities
{
    /// <summary>
    /// A value of a custom financial dimension ("&lt; Custom dimension &gt;"): its code and its
    /// description. D365 keeps custom dimension values here and points the dimension value at it
    /// through DimensionAttributeValue.EntityInstance.
    ///
    /// FinancialTagCategory identifies the custom dimension the value belongs to. D365 points it at
    /// the dimension's DimensionFinancialTagCategory row; that category is one-to-one with the custom
    /// DimensionAttribute, and is not modelled separately here, so the field holds the dimension.
    /// </summary>
    [Table("DimensionFinancialTag")]
    public class DimensionFinancialTag : Entity<long>
    {
        [Required]
        [StringLength(FieldLengths.DisplayValue)]
        public string Value { get; set; } = string.Empty;

        [Required]
        [StringLength(FieldLengths.Description)]
        public string Description { get; set; } = string.Empty;

        public long FinancialTagCategory { get; set; }
    }
}
