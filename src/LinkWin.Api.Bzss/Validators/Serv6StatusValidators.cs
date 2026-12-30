using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class Serv6StatusCreateDtoValidator : AbstractValidator<Serv6StatusCreateDto>
{
    public Serv6StatusCreateDtoValidator()
    {
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage("请填写中文状态名称");
        RuleFor(x => x.StatusLevel).Must(x => x is 1 or 2).WithMessage("请选择状态层级");
        RuleFor(x => x.ObjectType).Must(x => x is 1 or 2).WithMessage("请选择操作对象");
        RuleFor(x => x.ServKindId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ServTypeId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ServItemId).Must((r, id) => id == 0 || (id > 0 && r.StatusLevel == 2 && r.ServKindId > 0))
            .WithMessage("仅指定业务类型的二级状态可选择基础服务");
        RuleFor(x => x.Statusi).GreaterThan(0);
        RuleFor(x => x.ParentId).Must((r, p) => r.StatusLevel == 1 ? p == 0 : p > 0).WithMessage("请核对上级状态");
        RuleFor(x => x.Statuss).NotEmpty().Matches(@"\A[A-Za-z0-9_.-]{1,50}\z")
            .WithMessage("状态码仅支持字母、数字、点、下划线和短横线，最多 50 个字符");
        RuleFor(x => x.DisColor).MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class Serv6StatusUpdateDtoValidator : AbstractValidator<Serv6StatusUpdateDto>
{
    public Serv6StatusUpdateDtoValidator() => Include(new Serv6StatusCreateDtoValidator());
}
