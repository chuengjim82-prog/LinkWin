using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;

namespace LinkWin.Service.Localization;

public sealed record DataNameChange(string Chinese, Dictionary<int, string?> Translations)
{
    public static async Task<DataNameChange> PrepareAsync(ILanguageResourceService texts, Dictionary<string, string?> names)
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

    // 先为非空外键预留文本，插入业务行取得自增主键后，在同一会话中更新为正式编码。
    public Task<int> ReserveAsync(ILanguageWriteSession session, int area, string code, int sortIndex = 0)
        => session.CreateAsync(new TextChange(area, $"Pending.{Guid.NewGuid():N}", code,
            Chinese, new Dictionary<int, string?>(), sortIndex));

    public async Task SaveRowAsync(ILanguageWriteSession session, int area, IDataNameRow row,
        string title, int sortIndex, Func<Task> insert, bool appendId = false)
    {
        row.NameLtCn = Chinese;
        if (row.Id == 0)
        {
            row.NameLtId = await ReserveAsync(session, area, title, sortIndex);
            await insert();
        }
        if (row.Id <= 0 || row.NameLtId <= 0) throw new BusinessException("业务记录或名称关联无效");
        await SaveAsync(session, area, row.Id, row.NameLtId, appendId ? $"{title} {row.Id}" : title, sortIndex);
    }

    // 主键作为稳定编码，修改业务编码或移动项目时仍沿用原文本。
    public async Task<int> SaveAsync(ILanguageWriteSession session, int area, long id, int? nameId, string code, int sortIndex)
    {
        var change = new TextChange(area, $"Name.{id}", code, Chinese, Translations, sortIndex);
        if (nameId is not int textId) return await session.CreateAsync(change);
        await session.UpdateAsync(textId, change);
        return textId;
    }
}
