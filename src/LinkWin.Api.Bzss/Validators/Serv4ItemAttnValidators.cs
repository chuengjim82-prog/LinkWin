using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class Serv4ItemAttnCreateDtoValidator : AbstractValidator<Serv4ItemAttnCreateDto>
{
    public Serv4ItemAttnCreateDtoValidator()
    {
        RuleFor(x => x.ServItemId).GreaterThan(0);
        RuleFor(x => x.AttnType).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage("请填写中文附件名称");
        RuleFor(x => x.FileType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class Serv4ItemAttnUpdateDtoValidator : AbstractValidator<Serv4ItemAttnUpdateDto>
{
    public Serv4ItemAttnUpdateDtoValidator()
    {
        RuleFor(x => x.ServItemId).GreaterThan(0);
        RuleFor(x => x.AttnType).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage("请填写中文附件名称");
        RuleFor(x => x.FileType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
