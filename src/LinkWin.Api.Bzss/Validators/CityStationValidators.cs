using LinkWin.Core.Dtos;
using FluentValidation;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Api.Bzss.Validators;

public sealed class CityStationCreateDtoValidator : AbstractValidator<CityStationCreateDto>
{
    public CityStationCreateDtoValidator()
    {
        RuleFor(x => x.Names).Must(names => names != null && names.TryGetValue("zh", out var zh)
            && !string.IsNullOrWhiteSpace(zh)).WithMessage(MessageKeys.ChineseName.Chinese).WithState(_ => MessageKeys.ChineseName);
        RuleFor(x => x.CityId).GreaterThan(0);
        RuleFor(x => x.Remark).MaximumLength(2000);
    }
}

public sealed class CityStationUpdateDtoValidator : AbstractValidator<CityStationUpdateDto>
{
    public CityStationUpdateDtoValidator()
    {
        Include(new CityStationCreateDtoValidator());
    }
}
