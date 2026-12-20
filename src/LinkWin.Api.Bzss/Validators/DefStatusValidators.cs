using FluentValidation;
using LinkWin.Dtos.Bzss.Order;

namespace LinkWin.Api.Bzss.Validators;

public sealed class DefStatusCreateDtoValidator : AbstractValidator<DefStatusCreateDto>
{
    public DefStatusCreateDtoValidator()
    {
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage("请填写中文状态名称");
        RuleFor(x => x.StatusLevel).Must(x => x is 1 or 2).WithMessage("请选择状态层级");
        RuleFor(x => x.ObjectType).Must(x => x is 1 or 2).WithMessage("请选择操作对象");
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.ServTypeId).GreaterThan(0);
        RuleFor(x => x.ServKindId).NotNull().When(x => x.ServTypeId.HasValue).WithMessage("请先选择业务类型");
        RuleFor(x => x.Statuss).NotEmpty().Matches(@"\A[A-Za-z0-9_.-]{1,50}\z")
            .WithMessage("状态码仅支持字母、数字、点、下划线和短横线，最多 50 个字符");
        RuleFor(x => x.DisColor).MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class DefStatusUpdateDtoValidator : AbstractValidator<DefStatusUpdateDto>
{
    public DefStatusUpdateDtoValidator() => Include(new DefStatusCreateDtoValidator());
}
