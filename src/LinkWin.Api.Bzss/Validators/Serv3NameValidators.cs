using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class Serv3NameCreateDtoValidator : AbstractValidator<Serv3NameCreateDto>
{
    public Serv3NameCreateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class Serv3NameUpdateDtoValidator : AbstractValidator<Serv3NameUpdateDto>
{
    public Serv3NameUpdateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
