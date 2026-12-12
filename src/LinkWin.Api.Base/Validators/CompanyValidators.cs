using FluentValidation;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Api.Base.Validators;

public sealed class CompanyCreateDtoValidator : AbstractValidator<CompanyCreateDto>
{
    public CompanyCreateDtoValidator()
    {
        RuleFor(x => x.StatusS).NotEmpty().MaximumLength(50);
        RuleFor(x => x.EnName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.CnName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.CrNumber).NotEmpty().MaximumLength(100);
        RuleFor(x => x.LegalMan).NotEmpty().MaximumLength(50);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.CityName).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Address).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Phone).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Email).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(250);
    }
}

public sealed class CompanyUpdateDtoValidator : AbstractValidator<CompanyUpdateDto>
{
    public CompanyUpdateDtoValidator()
    {
        RuleFor(x => x.StatusS).NotEmpty().MaximumLength(50);
        RuleFor(x => x.EnName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.CnName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.CrNumber).NotEmpty().MaximumLength(100);
        RuleFor(x => x.LegalMan).NotEmpty().MaximumLength(50);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.CityName).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Address).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Phone).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Email).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(250);
    }
}
