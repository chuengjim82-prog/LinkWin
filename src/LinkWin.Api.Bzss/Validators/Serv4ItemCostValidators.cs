using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class Serv4ItemCostCreateDtoValidator : AbstractValidator<Serv4ItemCostCreateDto>
{
    public Serv4ItemCostCreateDtoValidator()
    {
        RuleFor(x => x.ServItemId).GreaterThan(0);
        RuleFor(x => x.FeeItemId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class Serv4ItemCostUpdateDtoValidator : AbstractValidator<Serv4ItemCostUpdateDto>
{
    public Serv4ItemCostUpdateDtoValidator()
    {
        RuleFor(x => x.ServItemId).GreaterThan(0);
        RuleFor(x => x.FeeItemId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
