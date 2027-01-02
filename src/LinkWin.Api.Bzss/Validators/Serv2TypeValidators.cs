using LinkWin.Core.Dtos;
using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class Serv2TypeCreateDtoValidator : AbstractValidator<Serv2TypeCreateDto>
{
    public Serv2TypeCreateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.DetailType).InclusiveBetween((byte)1, (byte)3).WithMessage("请选择订单明细类型");
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage(MessageKeys.ChineseName.Chinese).WithState(_ => MessageKeys.ChineseName);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class Serv2TypeUpdateDtoValidator : AbstractValidator<Serv2TypeUpdateDto>
{
    public Serv2TypeUpdateDtoValidator()
    {
        RuleFor(x => x.ServKindId).GreaterThan(0);
        RuleFor(x => x.DetailType).InclusiveBetween((byte)1, (byte)3).WithMessage("请选择订单明细类型");
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage(MessageKeys.ChineseName.Chinese).WithState(_ => MessageKeys.ChineseName);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}
