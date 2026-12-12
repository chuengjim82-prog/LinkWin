using FluentValidation;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Api.Base.Validators;

public sealed class CityCreateDtoValidator : AbstractValidator<CityCreateDto>
{
    public CityCreateDtoValidator()
    {
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameLc).NotEmpty().MaximumLength(100);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class CityUpdateDtoValidator : AbstractValidator<CityUpdateDto>
{
    public CityUpdateDtoValidator()
    {
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameLc).NotEmpty().MaximumLength(100);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
