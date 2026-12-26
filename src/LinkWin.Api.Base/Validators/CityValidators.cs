using FluentValidation;
using LinkWin.Dtos.Base.Basc;

namespace LinkWin.Api.Base.Validators;

public sealed class CityCreateDtoValidator : AbstractValidator<CityCreateDto>
{
    public CityCreateDtoValidator()
    {
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class CityUpdateDtoValidator : AbstractValidator<CityUpdateDto>
{
    public CityUpdateDtoValidator()
    {
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
