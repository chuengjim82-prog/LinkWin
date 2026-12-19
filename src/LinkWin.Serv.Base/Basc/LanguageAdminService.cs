using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;
using LinkWin.Service;
using Mapster;

namespace LinkWin.Serv.Base.Basc;

public interface ILanguageAdminService : IService
{
    Task<LanguageCatalog> CatalogAsync(CancellationToken ct);
    Task<PagedResult<LangTextDto>> TextsAsync(TextQuery query, CancellationToken ct);
    Task<int> LanguageAsync(int id, LanguageInput? input, CancellationToken ct);
    Task<int> AreaAsync(int id, LangAreaInput? input, CancellationToken ct);
    Task<int> TextAsync(int id, LangTextInput? input, CancellationToken ct);
}

public class LanguageAdminService(ILanguageRepository repo, ILangTextService texts) : ILanguageAdminService
{
    public async Task<LanguageCatalog> CatalogAsync(CancellationToken ct)
    {
        var apps = (await repo.AppsAsync(ct)).Select(x => new LanguageApp(x.Id, x.AppsName ?? x.AppsCode ?? x.Id.ToString())).ToList();
        apps.Insert(0, new LanguageApp(0, "公共模块"));
        var areas = (await repo.AreasAsync(ct)).Adapt<List<LangAreaDto>>();
        var used = (await repo.TextAreaIdsAsync(ct)).ToHashSet();
        foreach (var area in areas) area.HasTexts = used.Contains(area.Id);
        return new(apps, (await repo.LanguagesAsync(ct)).Adapt<List<LanguageDto>>(), areas);
    }

    public async Task<PagedResult<LangTextDto>> TextsAsync(TextQuery query, CancellationToken ct)
    {
        var (total, rows) = await repo.PageAsync(query.AreaId, query.MissingLanguageId, query, ct);
        var items = rows.Adapt<List<LangTextDto>>();
        if (items.Count > 0)
        {
            var translations = (await repo.ItemsAsync(rows.Select(x => x.Id).ToArray(), ct)).ToLookup(x => x.LangTextId);
            foreach (var item in items)
                item.Translations = translations[item.Id].ToDictionary(x => x.LanguageId, x => (string?)x.LangTextVal);
        }
        return new() { Total = total, Items = items };
    }

    private static T Edit<T>(int id, T? original) where T : LanguageRecord, new() =>
        id == 0 ? new T() : original?.Adapt<T>() ?? throw new BusinessException("记录不存在，请刷新后重试", ApiCodes.NotFound);

    private async Task<int> DeleteAsync<T>(T row, CancellationToken ct) where T : LanguageRecord
    {
        var deleted = row.Adapt<T>();
        deleted.IsDeleted = true;
        await repo.SaveAsync(deleted, row, ct);
        return row.Id;
    }

    public Task<int> LanguageAsync(int id, LanguageInput? input, CancellationToken ct) => repo.WriteAsync(async () =>
    {
        var list = await repo.LanguagesAsync(ct, true);
        var old = list.Find(x => x.Id == id && !x.IsDeleted);
        var row = Edit(id, old);
        if (input == null)
        {
            if (row.IsDefault || row.LangCode == "zh") throw new BusinessException("中文和默认语言不能删除");
            if (await repo.InUseAsync(id, ct)) throw new BusinessException("已有用户或译文使用该语言，请改为停用");
            return await DeleteAsync(row, ct);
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
                await repo.SaveAsync(changed, previous, ct);
            }
        await repo.SaveAsync(row, old, ct);
        return row.Id;
    }, ct);

    public Task<int> AreaAsync(int id, LangAreaInput? input, CancellationToken ct) => repo.WriteAsync(async () =>
    {
        var areas = (await repo.AreasAsync(ct)).ToDictionary(x => x.Id);
        var old = areas.GetValueOrDefault(id);
        var row = Edit(id, old);
        if (input == null)
        {
            if (areas.Values.Any(x => x.ParentId == id) || await repo.HasTextsAsync(id, ct))
                throw new BusinessException("请先移除下级模块和语言文本");
            return await DeleteAsync(row, ct);
        }
        input.Adapt(row);
        if (!Enum.IsDefined(row.AreaType)) throw new BusinessException("请选择有效的模块类型");
        if (old != null && old.AreaType != row.AreaType &&
            (areas.Values.Any(x => x.ParentId == id) || await repo.HasTextsAsync(id, ct)))
            throw new BusinessException("已有下级模块或语言文本，不能变更模块类型");
        row.AreaCode = row.AreaCode.Trim();
        if (old != null && old.AppsId != row.AppsId) throw new BusinessException("不能变更模块所属应用");
        if (row.AppsId != 0 && !(await repo.AppsAsync(ct)).Any(x => x.Id == row.AppsId))
            throw new BusinessException("所属应用不存在");
        if (areas.Values.Any(x => x.Id != id && x.AppsId == row.AppsId &&
            string.Equals(x.AreaCode, row.AreaCode, StringComparison.OrdinalIgnoreCase)))
            throw new BusinessException("该应用下模块编码已存在");
        var visited = new HashSet<int> { id };
        var parent = row.ParentId;
        while (parent != 0)
        {
            if (!visited.Add(parent)) throw new BusinessException("不能将模块移到自身或其下级模块");
            if (!areas.TryGetValue(parent, out var node) || node.AppsId != row.AppsId)
                throw new BusinessException("请选择同一应用下的上级模块");
            if (node.AreaType != row.AreaType) throw new BusinessException("上级模块类型必须与当前模块一致");
            parent = node.ParentId;
        }
        await repo.SaveAsync(row, old, ct);
        return row.Id;
    }, ct);

    public async Task<int> TextAsync(int id, LangTextInput? input, CancellationToken ct)
    {
        if (input == null) await texts.DeleteAsync(id, ct);
        else
        {
            var change = new TextChange(input.AreaId, input.TextCode, input.TextName, input.DefaultVal,
                input.Translations, input.SortIndex, input.Remark);
            if (id == 0) return await texts.CreateAsync(change, ct);
            await texts.UpdateAsync(id, change, ct);
        }
        return id;
    }
}
