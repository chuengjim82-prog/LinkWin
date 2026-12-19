using FluentValidation;
using LinkWin.Dtos.Base.Basc;

namespace LinkWin.Api.Base.Validators;

public sealed class ParameterCreateDtoValidator : AbstractValidator<ParameterCreateDto>
{
    public ParameterCreateDtoValidator()
    {
        RuleFor(x => x.AppsId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ParamCode).NotEmpty().MaximumLength(100);
        RuleFor(x => x.ParamName).NotEmpty().MaximumLength(250);
        RuleFor(x => x.ParamValue).MaximumLength(250);
        RuleFor(x => x.ParamType).MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class ParameterUpdateDtoValidator : AbstractValidator<ParameterUpdateDto>
{
    public ParameterUpdateDtoValidator() => Include(new ParameterCreateDtoValidator());
}
