using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class FeeUnitCreateDtoValidator : AbstractValidator<FeeUnitCreateDto>
{
    public FeeUnitCreateDtoValidator()
    {
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameAr).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class FeeUnitUpdateDtoValidator : AbstractValidator<FeeUnitUpdateDto>
{
    public FeeUnitUpdateDtoValidator()
    {
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameAr).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
