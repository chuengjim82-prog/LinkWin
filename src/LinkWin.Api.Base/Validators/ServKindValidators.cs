using FluentValidation;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Api.Base.Validators;

public sealed class ServKindCreateDtoValidator : AbstractValidator<ServKindCreateDto>
{
    public ServKindCreateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class ServKindUpdateDtoValidator : AbstractValidator<ServKindUpdateDto>
{
    public ServKindUpdateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
