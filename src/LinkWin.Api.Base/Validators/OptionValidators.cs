using FluentValidation;
using LinkWin.Dtos.Base.Basc;

namespace LinkWin.Api.Base.Validators;

public class OptionItemCreateDtoValidator : AbstractValidator<OptionItemCreateDto>
{
    public OptionItemCreateDtoValidator()
    {
        RuleFor(x => x.KindId).GreaterThan(0);
        RuleFor(x => x.ItemCode).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh) &&
            !string.IsNullOrWhiteSpace(zh) && names.Values.All(value => value == null || value.Length <= 250))
            .WithMessage("请填写中文名称，各语言名称最多 250 个字符");
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class OptionItemUpdateDtoValidator : AbstractValidator<OptionItemUpdateDto>
{
    public OptionItemUpdateDtoValidator() => Include(new OptionItemCreateDtoValidator());
}

public class OptionKindCreateDtoValidator : AbstractValidator<OptionKindCreateDto>
{
    public OptionKindCreateDtoValidator()
    {
        RuleFor(x => x.AppsId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.KindCode).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh) &&
            !string.IsNullOrWhiteSpace(zh) && names.Values.All(value => value == null || value.Length <= 250))
            .WithMessage("请填写中文名称，各语言名称最多 250 个字符");
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class OptionKindUpdateDtoValidator : AbstractValidator<OptionKindUpdateDto>
{
    public OptionKindUpdateDtoValidator() => Include(new OptionKindCreateDtoValidator());
}
