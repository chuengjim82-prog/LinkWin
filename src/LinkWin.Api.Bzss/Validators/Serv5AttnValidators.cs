using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class Serv5AttnCreateDtoValidator : AbstractValidator<Serv5AttnCreateDto>
{
    public Serv5AttnCreateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.OcrAction).MaximumLength(64).NotEmpty().When(x => x.NeExtract);
        RuleFor(x => x.AttnType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage("请填写中文附件名称");
        RuleFor(x => x.FileType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class Serv5AttnUpdateDtoValidator : AbstractValidator<Serv5AttnUpdateDto>
{
    public Serv5AttnUpdateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.OcrAction).MaximumLength(64).NotEmpty().When(x => x.NeExtract);
        RuleFor(x => x.AttnType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage("请填写中文附件名称");
        RuleFor(x => x.FileType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
