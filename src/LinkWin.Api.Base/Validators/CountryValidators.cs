using FluentValidation;
using LinkWin.Dtos.Base.Basc;

namespace LinkWin.Api.Base.Validators;

public sealed class CountryCreateDtoValidator : AbstractValidator<CountryCreateDto>
{
    public CountryCreateDtoValidator()
    {
        RuleFor(x => x.Code2).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Code3).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class CountryUpdateDtoValidator : AbstractValidator<CountryUpdateDto>
{
    public CountryUpdateDtoValidator()
    {
        RuleFor(x => x.Code2).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Code3).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
