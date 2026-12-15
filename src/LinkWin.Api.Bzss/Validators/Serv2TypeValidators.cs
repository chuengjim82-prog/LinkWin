using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class Serv2TypeCreateDtoValidator : AbstractValidator<Serv2TypeCreateDto>
{
    public Serv2TypeCreateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class Serv2TypeUpdateDtoValidator : AbstractValidator<Serv2TypeUpdateDto>
{
    public Serv2TypeUpdateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
