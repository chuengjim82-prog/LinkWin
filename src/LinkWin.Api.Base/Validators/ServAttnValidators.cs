using FluentValidation;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Api.Base.Validators;

public sealed class ServAttnCreateDtoValidator : AbstractValidator<ServAttnCreateDto>
{
    public ServAttnCreateDtoValidator()
    {
        RuleFor(x => x.ServTypeId).GreaterThan(0);
        RuleFor(x => x.FileNameEn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.FileNameCn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.AttnType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.FileType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class ServAttnUpdateDtoValidator : AbstractValidator<ServAttnUpdateDto>
{
    public ServAttnUpdateDtoValidator()
    {
        RuleFor(x => x.ServTypeId).GreaterThan(0);
        RuleFor(x => x.FileNameEn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.FileNameCn).NotEmpty().MaximumLength(100);
        RuleFor(x => x.AttnType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.FileType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
