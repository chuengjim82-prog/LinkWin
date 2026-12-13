using FluentValidation;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Api.Base.Validators;

public sealed class ConsigneeCreateDtoValidator : AbstractValidator<ConsigneeCreateDto>
{
    public ConsigneeCreateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameLc).NotEmpty().MaximumLength(200);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.CustRegNo).MaximumLength(50);
        RuleFor(x => x.CustVatNo).MaximumLength(50);
        RuleFor(x => x.Contact).MaximumLength(50);
        RuleFor(x => x.Phone).MaximumLength(50);
        RuleFor(x => x.Address).MaximumLength(100);
        RuleFor(x => x.Remark).MaximumLength(2000);
    }
}

public sealed class ConsigneeUpdateDtoValidator : AbstractValidator<ConsigneeUpdateDto>
{
    public ConsigneeUpdateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameLc).NotEmpty().MaximumLength(200);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.CustRegNo).MaximumLength(50);
        RuleFor(x => x.CustVatNo).MaximumLength(50);
        RuleFor(x => x.Contact).MaximumLength(50);
        RuleFor(x => x.Phone).MaximumLength(50);
        RuleFor(x => x.Address).MaximumLength(100);
        RuleFor(x => x.Remark).MaximumLength(2000);
    }
}

public sealed class ConsigneeFileBindDtoValidator : AbstractValidator<ConsigneeFileBindDto>
{
    public ConsigneeFileBindDtoValidator()
    {
        RuleFor(x => x.FormFileId).GreaterThanOrEqualTo(0);
    }
}
