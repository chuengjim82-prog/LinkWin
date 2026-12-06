using FluentValidation;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Api.Auth.Validators;

public class LoginDtoValidator : AbstractValidator<LoginDto>
{
    public LoginDtoValidator()
    {
        RuleFor(x => x.UserName).NotEmpty().WithMessage("请输入用户名或邮箱").MaximumLength(128);
        RuleFor(x => x.Password).NotEmpty().MaximumLength(128);
    }
}
