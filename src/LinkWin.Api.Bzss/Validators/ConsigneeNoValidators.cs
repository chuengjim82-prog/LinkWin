using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class ConsigneeNoCreateDtoValidator : AbstractValidator<ConsigneeNoCreateDto>
{
    public ConsigneeNoCreateDtoValidator()
    {
        RuleFor(x => x.ConsigneeId).GreaterThan(0);
        RuleFor(x => x.CustPortId).GreaterThan(0);
        RuleFor(x => x.AuthzNo).NotEmpty().MaximumLength(50);
        RuleFor(x => x.BegDate).NotEmpty();
        RuleFor(x => x.EndDate).NotEmpty();
        RuleFor(x => x.AuthzTypei).InclusiveBetween(0, 2);
        RuleFor(x => x.AuthzExpi).InclusiveBetween(1, 2);
        RuleFor(x => x.Remark).MaximumLength(2000);
    }
}

public sealed class ConsigneeNoUpdateDtoValidator : AbstractValidator<ConsigneeNoUpdateDto>
{
    public ConsigneeNoUpdateDtoValidator()
    {
        RuleFor(x => x.ConsigneeId).GreaterThan(0);
        RuleFor(x => x.CustPortId).GreaterThan(0);
        RuleFor(x => x.AuthzNo).NotEmpty().MaximumLength(50);
        RuleFor(x => x.BegDate).NotEmpty();
        RuleFor(x => x.EndDate).NotEmpty();
        RuleFor(x => x.AuthzTypei).InclusiveBetween(0, 2);
        RuleFor(x => x.AuthzExpi).InclusiveBetween(1, 2);
        RuleFor(x => x.Remark).MaximumLength(2000);
    }
}
