using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;

namespace LinkWin.Service.Localization;

public sealed record DataNameChange(string Chinese, Dictionary<int, string?> Translations)
{
    public static async Task<DataNameChange> PrepareAsync(ILangTextService texts, Dictionary<string, string?> names)
    {
        if (names == null || !names.TryGetValue("zh", out var zh) || string.IsNullOrWhiteSpace(zh))
            throw new BusinessException("请填写中文名称");
        var languages = (await texts.GetLanguagesAsync()).ToDictionary(l => l.LangCode);
        var translations = new Dictionary<int, string?>();
        foreach (var (code, value) in names)
        {
            if (code == "zh") continue;
            if (!languages.TryGetValue(code, out var language))
                throw new BusinessException("可用语言已变化，请刷新后重试");
            translations[language.Language] = value?.Trim();
        }
        return new(zh.Trim(), translations);
    }

    // 主键作为稳定编码，修改业务编码或移动项目时仍沿用原文本。
    public async Task<int> SaveAsync(ILanguageWriteSession session, int area, int id, int? nameId, string code, int sortIndex)
    {
        var change = new TextChange(area, $"Name.{id}", code, Chinese, Translations, sortIndex);
        if (nameId is not int textId) return await session.CreateAsync(change);
        await session.UpdateAsync(textId, change);
        return textId;
    }
}
