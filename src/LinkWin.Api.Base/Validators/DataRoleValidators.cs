using FluentValidation;
using LinkWin.Dtos.Base.Auth;
namespace LinkWin.Api.Base.Validators;

public sealed class DataRoleCreateDtoValidator : AbstractValidator<DataRoleCreateDto>
{
    public DataRoleCreateDtoValidator()
    {
        RuleFor(x => x.RoleCode).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Names).NotNull();
        RuleFor(x => x.AppsId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class DataRoleUpdateDtoValidator : AbstractValidator<DataRoleUpdateDto>
{
    public DataRoleUpdateDtoValidator()
    {
        RuleFor(x => x.RoleCode).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Names).NotNull();
        RuleFor(x => x.AppsId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
