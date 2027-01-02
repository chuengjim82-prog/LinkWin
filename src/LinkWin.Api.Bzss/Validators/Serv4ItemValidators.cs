using LinkWin.Core.Dtos;
using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class Serv4ItemCreateDtoValidator : AbstractValidator<Serv4ItemCreateDto>
{
    public Serv4ItemCreateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage(MessageKeys.ChineseName.Chinese).WithState(_ => MessageKeys.ChineseName);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class Serv4ItemUpdateDtoValidator : AbstractValidator<Serv4ItemUpdateDto>
{
    public Serv4ItemUpdateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage(MessageKeys.ChineseName.Chinese).WithState(_ => MessageKeys.ChineseName);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
