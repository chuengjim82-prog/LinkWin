using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class SupplierCreateDtoValidator : AbstractValidator<SupplierCreateDto>
{
    public SupplierCreateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameLc).NotEmpty().MaximumLength(200);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.SuppType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Contact).MaximumLength(50);
        RuleFor(x => x.Phone).MaximumLength(50);
        RuleFor(x => x.WebUrl).MaximumLength(250);
        RuleFor(x => x.Address).MaximumLength(100);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class SupplierUpdateDtoValidator : AbstractValidator<SupplierUpdateDto>
{
    public SupplierUpdateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameLc).NotEmpty().MaximumLength(200);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.SuppType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Contact).MaximumLength(50);
        RuleFor(x => x.Phone).MaximumLength(50);
        RuleFor(x => x.WebUrl).MaximumLength(250);
        RuleFor(x => x.Address).MaximumLength(100);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
