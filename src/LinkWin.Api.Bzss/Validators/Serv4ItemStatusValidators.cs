using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class Serv4ItemStatusCreateDtoValidator : AbstractValidator<Serv4ItemStatusCreateDto>
{
    public Serv4ItemStatusCreateDtoValidator()
    {
        RuleFor(x => x.ServItemId).GreaterThan(0);
        RuleFor(x => x.DefStatusId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class Serv4ItemStatusUpdateDtoValidator : AbstractValidator<Serv4ItemStatusUpdateDto>
{
    public Serv4ItemStatusUpdateDtoValidator()
    {
        RuleFor(x => x.ServItemId).GreaterThan(0);
        RuleFor(x => x.DefStatusId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
