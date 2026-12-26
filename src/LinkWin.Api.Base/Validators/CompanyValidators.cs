using FluentValidation;
using LinkWin.Dtos.Base.Basc;

namespace LinkWin.Api.Base.Validators;

public sealed class CompanyCreateDtoValidator : AbstractValidator<CompanyCreateDto>
{
    public CompanyCreateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameLc).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.CrNumber).NotEmpty().MaximumLength(100);
        RuleFor(x => x.LegalName).NotEmpty().MaximumLength(50);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.ExpDate).NotEmpty();
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class CompanyUpdateDtoValidator : AbstractValidator<CompanyUpdateDto>
{
    public CompanyUpdateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameLc).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.CrNumber).NotEmpty().MaximumLength(100);
        RuleFor(x => x.LegalName).NotEmpty().MaximumLength(50);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.ExpDate).NotEmpty();
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
