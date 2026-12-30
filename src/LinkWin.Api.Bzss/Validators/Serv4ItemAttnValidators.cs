using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class Serv4ItemAttnCreateDtoValidator : AbstractValidator<Serv4ItemAttnCreateDto>
{
    public Serv4ItemAttnCreateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.ServItemId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ServStatusId).GreaterThan(0);
        RuleFor(x => x.ServTypeId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ServAttnId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class Serv4ItemAttnUpdateDtoValidator : AbstractValidator<Serv4ItemAttnUpdateDto>
{
    public Serv4ItemAttnUpdateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.ServItemId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ServStatusId).GreaterThan(0);
        RuleFor(x => x.ServTypeId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ServAttnId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
