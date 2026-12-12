using FluentValidation;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Api.Base.Validators;

public sealed class CsReceiverCreateDtoValidator : AbstractValidator<CsReceiverCreateDto>
{
    public CsReceiverCreateDtoValidator()
    {
        RuleFor(x => x.CustomerId).GreaterThan(0);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.Contact).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Phone).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Address).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class CsReceiverUpdateDtoValidator : AbstractValidator<CsReceiverUpdateDto>
{
    public CsReceiverUpdateDtoValidator()
    {
        RuleFor(x => x.CustomerId).GreaterThan(0);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.Contact).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Phone).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Address).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
