using FluentValidation;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Api.Base.Validators;

public sealed class FeeItemCreateDtoValidator : AbstractValidator<FeeItemCreateDto>
{
    public FeeItemCreateDtoValidator()
    {
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.ItemUnit).NotEmpty().MaximumLength(50);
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
        RuleFor(x => x.ItemUnit).NotEmpty().MaximumLength(50);
        RuleFor(x => x.SuppType).MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
