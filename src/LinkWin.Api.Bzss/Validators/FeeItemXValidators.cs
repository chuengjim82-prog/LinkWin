using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class FeeItemXCreateDtoValidator : AbstractValidator<FeeItemXCreateDto>
{
    public FeeItemXCreateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.ServTypeIds).NotNull();
        RuleFor(x => x.ServTypeIds).NotEmpty().When(x => !x.IsCommon);
        RuleFor(x => x.ServTypeIds).Empty().When(x => x.IsCommon);
        RuleForEach(x => x.ServTypeIds).GreaterThan(0);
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
        RuleFor(x => x.ServTypeIds).NotNull();
        RuleFor(x => x.ServTypeIds).NotEmpty().When(x => !x.IsCommon);
        RuleFor(x => x.ServTypeIds).Empty().When(x => x.IsCommon);
        RuleForEach(x => x.ServTypeIds).GreaterThan(0);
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
        RuleFor(x => x.ServTypeIds).NotNull();
        RuleFor(x => x.ServTypeIds).NotEmpty().When(x => !x.IsCommon);
        RuleFor(x => x.ServTypeIds).Empty().When(x => x.IsCommon);
        RuleForEach(x => x.ServTypeIds).GreaterThan(0);
        RuleFor(x => x.ServItemId).InclusiveBetween(0L, (long)int.MaxValue);
        RuleFor(x => x.FeeItemIds).NotEmpty();
        RuleForEach(x => x.FeeItemIds).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
