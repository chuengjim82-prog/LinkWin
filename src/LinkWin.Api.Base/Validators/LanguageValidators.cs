using System.Text;
using FluentValidation;
using LinkWin.Dtos.Base.Basc;

namespace LinkWin.Api.Base.Validators;

// 管理名称和备注是 Chinese_PRC_CI_AS varchar，按字节校验并拒绝有损转换。
internal static class LanguageFields
{
    private static readonly Encoding DbEncoding = CodePagesEncodingProvider.Instance.GetEncoding(936)!;
    internal static bool Fits(string? value, int bytes) => value == null ||
        (DbEncoding.GetByteCount(value) <= bytes && DbEncoding.GetString(DbEncoding.GetBytes(value)) == value);
}

public class LanguageInputValidator : AbstractValidator<LanguageInput>
{
    public LanguageInputValidator()
    {
        RuleFor(x => x.LangCode).NotEmpty().MaximumLength(50).Matches(@"^[a-zA-Z]{2,8}(-[a-zA-Z0-9]{1,8})*$");
        RuleFor(x => x.LngNameCn).NotEmpty().Must(v => LanguageFields.Fits(v, 200)).WithMessage("中文名称超长或含不支持的字符");
        RuleFor(x => x.LngNameNl).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Remark).Must(v => LanguageFields.Fits(v, 255)).WithMessage("备注超长或含不支持的字符");
    }
}

public class LangAreaInputValidator : AbstractValidator<LangAreaInput>
{
    public LangAreaInputValidator()
    {
        RuleFor(x => x.AreaType).IsInEnum().WithMessage("请选择有效的模块类型");
        RuleFor(x => x.AppsId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ParentId).GreaterThanOrEqualTo(0);
        RuleFor(x => x.AreaCode).NotEmpty().MaximumLength(50).Matches(@"^[A-Za-z0-9_.-]+$");
        RuleFor(x => x.AreaName).NotEmpty().Must(v => LanguageFields.Fits(v, 200)).WithMessage("模块名称超长或含不支持的字符");
        RuleFor(x => x.Remark).Must(v => LanguageFields.Fits(v, 255)).WithMessage("备注超长或含不支持的字符");
    }
}

public class LangTextInputValidator : AbstractValidator<LangTextInput>
{
    public LangTextInputValidator()
    {
        RuleFor(x => x.AreaId).GreaterThan(0);
        RuleFor(x => x.TextCode).NotEmpty().MaximumLength(200).Matches(@"^[A-Za-z0-9_.-]+$");
        RuleFor(x => x.TextName).NotEmpty().Must(v => LanguageFields.Fits(v, 200)).WithMessage("文本名称超长或含不支持的字符");
        RuleFor(x => x.DefaultVal).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Translations).NotNull();
        RuleForEach(x => x.Translations).Must(x => x.Value == null || x.Value.Length <= 250).WithMessage("翻译内容最多 250 个字符");
        RuleFor(x => x.Remark).Must(v => LanguageFields.Fits(v, 255)).WithMessage("备注超长或含不支持的字符");
    }
}
