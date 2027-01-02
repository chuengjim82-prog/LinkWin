using FluentValidation;
using LinkWin.Dtos.Fmis.Base;

namespace LinkWin.Api.Fmis.Validators.Base;

public sealed class AccountFundFieldsValidator : AbstractValidator<AccountFundFieldsDto>
{
    public AccountFundFieldsValidator()
    {
        RuleFor(x => x.Statusi).LessThanOrEqualTo((byte)4);
        RuleFor(x => x.CompanyId).GreaterThan(0);
        When(x => x.Statusi != 0, () =>
        {
            RuleFor(x => x.CompanyId).NotNull();
            RuleFor(x => x.OpenDate).NotNull();
        });
        RuleFor(x => x.ShortName).NotEmpty().MaximumLength(50);
        RuleFor(x => x.AccountName).NotEmpty().MaximumLength(250);
        RuleFor(x => x.AccountNum).NotEmpty().MaximumLength(50);
        RuleFor(x => x.AccountBank).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Currency).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Remark).MaximumLength(255);
        RuleFor(x => x.CountryId).GreaterThan(0);
        RuleFor(x => x.MakerId).GreaterThan(0);
        RuleFor(x => x.ApproverId).GreaterThan(0);
        RuleFor(x => x.ReconcilerId).GreaterThan(0);
    }
}

public sealed class AccountFundCreateValidator : AbstractValidator<AccountFundCreateDto>
{
    public AccountFundCreateValidator()
    {
        Include(new AccountFundFieldsValidator());
        RuleFor(x => x.OpenAmount).PrecisionScale(20, 2, true);
    }
}

public sealed class AccountFundUpdateValidator : AbstractValidator<AccountFundUpdateDto>
{
    public AccountFundUpdateValidator()
    {
        Include(new AccountFundFieldsValidator());
        RuleFor(x => x.RowVer).Must(version => version is { Length: 8 });
    }
}
