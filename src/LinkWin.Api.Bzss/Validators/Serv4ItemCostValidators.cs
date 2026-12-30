using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class Serv4ItemCostCreateDtoValidator : AbstractValidator<Serv4ItemCostCreateDto>
{
    public Serv4ItemCostCreateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.ServItemId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ServStatusId).GreaterThan(0);
        RuleFor(x => x.FeeItemId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class Serv4ItemCostUpdateDtoValidator : AbstractValidator<Serv4ItemCostUpdateDto>
{
    public Serv4ItemCostUpdateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.ServItemId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ServStatusId).GreaterThan(0);
        RuleFor(x => x.FeeItemId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class Serv4ItemCostBatchCreateDtoValidator : AbstractValidator<Serv4ItemCostBatchCreateDto>
{
    public Serv4ItemCostBatchCreateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.ServItemId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ServStatusId).GreaterThan(0);
        RuleFor(x => x.FeeItemIds).NotEmpty();
        RuleForEach(x => x.FeeItemIds).GreaterThan(0);
    }
}
