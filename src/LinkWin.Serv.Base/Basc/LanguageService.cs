using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Basc;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Repo.Base.Basc;
using Mapster;

namespace LinkWin.Serv.Base.Basc;

public partial class LanguageService(
    ILanguageRepository repo, ILangAreaService areas, ILangTextItemRepository items) : ILanguageService
{
    public async Task<LanguageCatalog> CatalogAsync(CancellationToken ct)
    {
        var apps = await areas.AppsAsync(ct);
        var modules = await areas.ListAsync(ct);
        var languages = (await repo.ListAsync(ct)).Adapt<List<LanguageDto>>();
        return new(apps, languages, modules);
    }

    public Task<int> SaveAsync(int id, LanguageInput? input, CancellationToken ct) => repo.WriteAsync(async session =>
    {
        var list = session.Items;
        var old = list.FirstOrDefault(x => x.Id == id && !x.IsDeleted);
        var row = id == 0 ? new Language() : old?.Adapt<Language>()
            ?? throw new BusinessException("记录不存在，请刷新后重试", ApiCodes.NotFound);
        if (input == null)
        {
            if (row.IsDefault || row.LangCode == "zh") throw new BusinessException("中文和默认语言不能删除");
            if (await items.HasTranslationsAsync(id, session.Transaction, ct) ||
                await repo.HasUsersAsync(id, session.Transaction, ct))
                throw new BusinessException("已有用户或译文使用该语言，请改为停用");
            row.IsDeleted = true;
            return await session.SaveAsync(row, old);
        }
        input.Adapt(row);
        row.LangCode = row.LangCode.Trim().ToLowerInvariant();
        if (old != null && !string.Equals(old.LangCode, row.LangCode, StringComparison.OrdinalIgnoreCase))
            throw new BusinessException("语言编码创建后不可修改");
        if (list.Any(x => x.Id != id && string.Equals(x.LangCode, row.LangCode, StringComparison.OrdinalIgnoreCase)))
            throw new BusinessException("语言编码已存在或已被删除记录占用");
        if (!row.IsActived && (row.IsDefault || row.LangCode == "zh"))
            throw new BusinessException("中文和默认语言不能停用");
        var defaults = list.Where(x => !x.IsDeleted && x.IsDefault && x.Id != id).ToList();
        if (!row.IsDefault && defaults.Count != 1) throw new BusinessException("请先将其他语言设为默认");
        if (row.IsDefault)
            foreach (var previous in defaults)
            {
                var changed = previous.Adapt<Language>();
                changed.IsDefault = false;
                await session.SaveAsync(changed, previous);
            }
        return await session.SaveAsync(row, old);
    }, ct);
}
