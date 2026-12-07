using FluentValidation;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Validation;

namespace IAX.IXApi.Modules.Finance.Foundation.Markup;

public sealed class MarkupGroupDtoValidator : BaseValidator<MarkupGroupDto>
{
    public MarkupGroupDtoValidator()
    {
        RuleFor(x => x.GroupId).NotEmpty().MaximumLength(FieldLengths.MarkupGroup);
        RuleFor(x => x.Txt).MaximumLength(FieldLengths.Txt);
        RuleFor(x => x.ModuleType)
            .Must(x => x is MarkupModuleType.Customer or MarkupModuleType.Vendor or MarkupModuleType.Inventory)
            .WithMessage("A charges group belongs to the customer, vendor or inventory module.");
    }
}
