using FluentValidation;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Api.Base.Validators;

public sealed class ServTypeCreateDtoValidator : AbstractValidator<ServTypeCreateDto>
{
    public ServTypeCreateDtoValidator()
    {
        RuleFor(x => x.KindId).GreaterThan(0);
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class ServTypeUpdateDtoValidator : AbstractValidator<ServTypeUpdateDto>
{
    public ServTypeUpdateDtoValidator()
    {
        RuleFor(x => x.KindId).GreaterThan(0);
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
