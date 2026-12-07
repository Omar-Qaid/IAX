using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Contracts;

namespace IAX.IXApi.Modules.Finance.Foundation.Markup
{
    public class MarkupGroupDto : EntityDto<long>
    {
        public MarkupModuleType ModuleType { get; set; }
        public string GroupId { get; set; } = string.Empty;
        public string Txt { get; set; } = string.Empty;
    }
}
