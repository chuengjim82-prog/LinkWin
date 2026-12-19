using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class FeeUnitCreateDtoValidator : AbstractValidator<FeeUnitCreateDto>
{
    public FeeUnitCreateDtoValidator()
    {
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage("请填写中文名称");
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class FeeUnitUpdateDtoValidator : AbstractValidator<FeeUnitUpdateDto>
{
    public FeeUnitUpdateDtoValidator()
    {
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage("请填写中文名称");
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
