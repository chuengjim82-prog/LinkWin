using FluentValidation;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Api.Base.Validators;

// 菜单业务规则由手写校验器维护，CodeGen 跳过这两个 DTO。
public sealed class CrudMenuCreateDtoValidator : AbstractValidator<CrudMenuCreateDto>
{
    public CrudMenuCreateDtoValidator()
    {
        RuleFor(x => x.AppsId).GreaterThan(0).When(x => x.AppsId.HasValue);
        RuleFor(x => x.MenuCode).NotEmpty().MaximumLength(50);
        RuleFor(x => x.MenuName).MaximumLength(50);
        RuleFor(x => x.MenuType).Must(value => CrudMenuTypeCodes.TryParse(value, out _))
            .WithMessage("菜单类型只能选择目录或菜单");
        RuleFor(x => x.IconName).NotEmpty().MaximumLength(50);
        RuleFor(x => x.RoutePath).MaximumLength(200);
        RuleFor(x => x.Redirect).MaximumLength(200);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class CrudMenuUpdateDtoValidator : AbstractValidator<CrudMenuUpdateDto>
{
    public CrudMenuUpdateDtoValidator()
    {
        RuleFor(x => x.AppsId).GreaterThan(0).When(x => x.AppsId.HasValue);
        RuleFor(x => x.MenuCode).NotEmpty().MaximumLength(50);
        RuleFor(x => x.MenuName).MaximumLength(50);
        RuleFor(x => x.MenuType).Must(value => CrudMenuTypeCodes.TryParse(value, out _))
            .WithMessage("菜单类型只能选择目录或菜单");
        RuleFor(x => x.IconName).NotEmpty().MaximumLength(50);
        RuleFor(x => x.RoutePath).MaximumLength(200);
        RuleFor(x => x.Redirect).MaximumLength(200);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
