using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class ServCostCreateDtoValidator : AbstractValidator<ServCostCreateDto>
{
    public ServCostCreateDtoValidator()
    {
        RuleFor(x => x.ServTypeId).GreaterThan(0);
        RuleFor(x => x.FeeItemId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class ServCostUpdateDtoValidator : AbstractValidator<ServCostUpdateDto>
{
    public ServCostUpdateDtoValidator()
    {
        RuleFor(x => x.ServTypeId).GreaterThan(0);
        RuleFor(x => x.FeeItemId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
