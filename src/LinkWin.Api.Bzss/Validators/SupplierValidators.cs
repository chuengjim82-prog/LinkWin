using LinkWin.Core.Dtos;
using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class SupplierCreateDtoValidator : AbstractValidator<SupplierCreateDto>
{
    public SupplierCreateDtoValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage(MessageKeys.ChineseName.Chinese).WithState(_ => MessageKeys.ChineseName);
        RuleForEach(x => x.Names.Values).MaximumLength(200).When(x => x.Names != null);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.SuppTypes).NotEmpty();
        RuleForEach(x => x.SuppTypes).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Contact).MaximumLength(50);
        RuleFor(x => x.Phone).MaximumLength(50);
        RuleFor(x => x.WebUrl).MaximumLength(250);
        RuleFor(x => x.Address).MaximumLength(100);
        RuleFor(x => x.Remark).MaximumLength(255);
    }
}

public sealed class SupplierUpdateDtoValidator : AbstractValidator<SupplierUpdateDto>
{
    public SupplierUpdateDtoValidator() => Include(new SupplierCreateDtoValidator());
}
