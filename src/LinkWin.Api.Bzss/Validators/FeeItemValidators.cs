using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class FeeItemCreateDtoValidator : AbstractValidator<FeeItemCreateDto>
{
    public FeeItemCreateDtoValidator()
    {
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage("请填写中文名称");
        RuleFor(x => x.FeeUnitId).GreaterThan(0);
        RuleFor(x => x.SuppType).MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class FeeItemUpdateDtoValidator : AbstractValidator<FeeItemUpdateDto>
{
    public FeeItemUpdateDtoValidator()
    {
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage("请填写中文名称");
        RuleFor(x => x.FeeUnitId).GreaterThan(0);
        RuleFor(x => x.SuppType).MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
