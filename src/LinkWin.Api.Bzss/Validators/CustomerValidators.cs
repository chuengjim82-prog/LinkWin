using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class CustomerCreateDtoValidator : AbstractValidator<CustomerCreateDto>
{
    public CustomerCreateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.CityName).MaximumLength(50);
        RuleFor(x => x.Contact).MaximumLength(50);
        RuleFor(x => x.Phone).MaximumLength(50);
        RuleFor(x => x.Email).MaximumLength(50);
        RuleFor(x => x.Address).MaximumLength(100);
        RuleFor(x => x.Remark).MaximumLength(255);
        RuleFor(x => x.SaleManId).Must(id => id is null || id > 0);
        RuleFor(x => x.MercherId).Must(id => id is null || id > 0);
    }
}

public sealed class CustomerUpdateDtoValidator : AbstractValidator<CustomerUpdateDto>
{
    public CustomerUpdateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.NameCn).NotEmpty().MaximumLength(250);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.CityName).MaximumLength(50);
        RuleFor(x => x.Contact).MaximumLength(50);
        RuleFor(x => x.Phone).MaximumLength(50);
        RuleFor(x => x.Email).MaximumLength(50);
        RuleFor(x => x.Address).MaximumLength(100);
        RuleFor(x => x.Remark).MaximumLength(255);
        RuleFor(x => x.SaleManId).Must(id => id is null || id > 0);
        RuleFor(x => x.MercherId).Must(id => id is null || id > 0);
    }
}
