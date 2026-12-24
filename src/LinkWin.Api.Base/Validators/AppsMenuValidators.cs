using FluentValidation;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Api.Base.Validators;

// 菜单业务规则由手写校验器维护，CodeGen 跳过这两个 DTO。
public sealed class AppsMenuCreateDtoValidator : AbstractValidator<AppsMenuCreateDto>
{
    public AppsMenuCreateDtoValidator()
    {
        RuleFor(x => x.AppsId).GreaterThan(0).When(x => x.AppsId.HasValue);
        RuleFor(x => x.MenuCode).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Names).NotNull();
        RuleForEach(x => x.Names).Must(pair => pair.Value is null || pair.Value.Length <= 200)
            .WithMessage("菜单名称不能超过200个字符");
        RuleFor(x => x.MenuType).Must(value => AppsMenuTypeCodes.TryParse(value, out _))
            .WithMessage("菜单类型只能选择目录或菜单");
        RuleFor(x => x.IconName).NotEmpty().MaximumLength(50);
        RuleFor(x => x.RoutePath).MaximumLength(200);
        RuleFor(x => x.Redirect).MaximumLength(200);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class AppsMenuUpdateDtoValidator : AbstractValidator<AppsMenuUpdateDto>
{
    public AppsMenuUpdateDtoValidator()
    {
        RuleFor(x => x.AppsId).GreaterThan(0).When(x => x.AppsId.HasValue);
        RuleFor(x => x.MenuCode).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Names).NotNull();
        RuleForEach(x => x.Names).Must(pair => pair.Value is null || pair.Value.Length <= 200)
            .WithMessage("菜单名称不能超过200个字符");
        RuleFor(x => x.MenuType).Must(value => AppsMenuTypeCodes.TryParse(value, out _))
            .WithMessage("菜单类型只能选择目录或菜单");
        RuleFor(x => x.IconName).NotEmpty().MaximumLength(50);
        RuleFor(x => x.RoutePath).MaximumLength(200);
        RuleFor(x => x.Redirect).MaximumLength(200);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
