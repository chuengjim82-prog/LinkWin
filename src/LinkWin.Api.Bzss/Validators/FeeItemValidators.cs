using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class FeeItemCreateDtoValidator : AbstractValidator<FeeItemCreateDto>
{
    public FeeItemCreateDtoValidator()
    {
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameAr).NotEmpty().MaximumLength(250);
        RuleFor(x => x.FeeUnitId).GreaterThan(0);
        RuleFor(x => x.SuppType).MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class FeeItemUpdateDtoValidator : AbstractValidator<FeeItemUpdateDto>
{
    public FeeItemUpdateDtoValidator()
    {
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameAr).NotEmpty().MaximumLength(250);
        RuleFor(x => x.FeeUnitId).GreaterThan(0);
        RuleFor(x => x.SuppType).MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
