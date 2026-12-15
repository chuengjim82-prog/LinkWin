using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class Serv1KindCreateDtoValidator : AbstractValidator<Serv1KindCreateDto>
{
    public Serv1KindCreateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class Serv1KindUpdateDtoValidator : AbstractValidator<Serv1KindUpdateDto>
{
    public Serv1KindUpdateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
