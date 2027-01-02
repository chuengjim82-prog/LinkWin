using LinkWin.Core.Localization;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Basc;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Repo.Base.Basc;
using Mapster;

namespace LinkWin.Serv.Base.Basc;

public partial class LangAreaService(ILangAreaRepository repo, ILangItemRepository texts, ILanguageResourceService languages) : ILangAreaService
{
    public async Task<List<LanguageApp>> AppsAsync(CancellationToken ct)
    {
        var rows = await repo.AppsAsync(ct);
        var names = await languages.ResolveDisplayNamesAsync(rows.Select(x => (x.NameLtId, x.NameLtCn)), ct);
        var apps = rows
            .Select(x => new LanguageApp(x.Id, names.GetValueOrDefault(x.NameLtId) ?? x.AppsCode ?? x.Id.ToString())).ToList();
        apps.Insert(0, new LanguageApp(0, "公共模块"));
        return apps;
    }

    public async Task<List<LangAreaDto>> ListAsync(CancellationToken ct)
    {
        var areas = (await repo.ListAsync(ct)).Adapt<List<LangAreaDto>>();
        var used = (await texts.TextAreaIdsAsync(ct)).ToHashSet();
        foreach (var area in areas) area.HasTexts = used.Contains(area.Id);
        return areas;
    }

    public Task<int> SaveAsync(int id, LangAreaInput? input, CancellationToken ct) => repo.WriteAsync(async session =>
    {
        var areas = session.Items.ToDictionary(x => x.Id);
        var old = areas.GetValueOrDefault(id);
        var row = id == 0 ? new LangArea() : old?.Adapt<LangArea>()
            ?? throw new BusinessException("记录不存在，请刷新后重试", ApiCodes.NotFound);
        if (input == null)
        {
            if (areas.Values.Any(x => x.ParentId == id) || await texts.HasTextsAsync(id, session.Transaction, ct))
                throw new BusinessException("请先移除下级模块和语言文本");
            row.IsDeleted = true;
            return await session.SaveAsync(row, old);
        }
        input.Adapt(row);
        if (!Enum.IsDefined(row.AreaType)) throw new BusinessException("请选择有效的模块类型");
        if (old != null && old.AreaType != row.AreaType &&
            (areas.Values.Any(x => x.ParentId == id) || await texts.HasTextsAsync(id, session.Transaction, ct)))
            throw new BusinessException("已有下级模块或语言文本，不能变更模块类型");
        row.AreaCode = row.AreaCode.Trim();
        if (old != null && old.AppsId != row.AppsId) throw new BusinessException("不能变更模块所属应用");
        if (row.AppsId != 0 && !await repo.AppExistsAsync(row.AppsId, session.Transaction, ct))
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
        return await session.SaveAsync(row, old);
    }, ct);
}
