using FluentValidation;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Api.Base.Validators;

public sealed class CurrencyCreateDtoValidator : AbstractValidator<CurrencyCreateDto>
{
    public CurrencyCreateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Symbol).NotEmpty().MaximumLength(1);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class CurrencyUpdateDtoValidator : AbstractValidator<CurrencyUpdateDto>
{
    public CurrencyUpdateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Symbol).NotEmpty().MaximumLength(1);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
