using FluentValidation;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Api.Base.Validators;

public sealed class DataInfoCreateDtoValidator : AbstractValidator<DataInfoCreateDto>
{
    public DataInfoCreateDtoValidator()
    {
        RuleFor(x => x.AppsId).GreaterThan(0);
        RuleFor(x => x.ParentId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.DataType).Must(type => type is 1 or 2);
        RuleFor(x => x.DataCode).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Names).NotNull();
        RuleForEach(x => x.Names).Must(pair => pair.Value is null || pair.Value.Length <= 200)
            .WithMessage("资源名称不能超过200个字符");
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class DataInfoUpdateDtoValidator : AbstractValidator<DataInfoUpdateDto>
{
    public DataInfoUpdateDtoValidator() => Include(new DataInfoCreateDtoValidator());
}
