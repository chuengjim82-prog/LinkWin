using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class FeeItemXCreateDtoValidator : AbstractValidator<FeeItemXCreateDto>
{
    public FeeItemXCreateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.ServTypeId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ServItemId).InclusiveBetween(0L, (long)int.MaxValue);
        RuleFor(x => x.FeeItemId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class FeeItemXUpdateDtoValidator : AbstractValidator<FeeItemXUpdateDto>
{
    public FeeItemXUpdateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.ServTypeId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ServItemId).InclusiveBetween(0L, (long)int.MaxValue);
        RuleFor(x => x.FeeItemId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class FeeItemXBatchCreateDtoValidator : AbstractValidator<FeeItemXBatchCreateDto>
{
    public FeeItemXBatchCreateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.ServTypeId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ServItemId).InclusiveBetween(0L, (long)int.MaxValue);
        RuleFor(x => x.FeeItemIds).NotEmpty();
        RuleForEach(x => x.FeeItemIds).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
