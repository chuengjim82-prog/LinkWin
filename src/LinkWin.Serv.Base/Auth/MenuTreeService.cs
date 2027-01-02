using LinkWin.Core.Localization;
using LinkWin.Core.Dtos;
using LinkWin.Repo.Base.Auth;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public class MenuTreeService : IMenuTreeService
{
    private readonly ILanguageResourceService _texts;
    private readonly IAppsMenuRepository _menuRepo;
    private readonly IAppsInfoRepository _appsRepo;

    public MenuTreeService(IAppsMenuRepository menuRepo, IAppsInfoRepository appsRepo, ILanguageResourceService texts)
    {
        _texts = texts;
        _menuRepo = menuRepo;
        _appsRepo = appsRepo;
    }

    public async Task<List<MenuTreeDto>> GetMenuTreeAsync(string? appsCode, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(appsCode))
            throw new BusinessException("请指定应用编码");

        var app = await _appsRepo.GetByCodeAsync(appsCode.Trim(), ct);
        if (app == null) throw new BusinessException("应用不存在", ApiCodes.NotFound);

        var all = await _menuRepo.ListByAppAsync(app.Id, ct);
        var names = await _texts.GetListAsync(all.Select(m => m.NameLtId), ct);
        var nodes = all
            .Where(m => m.IsDeleted == false && !m.IsHided)
            .OrderBy(m => m.SortIndex)
            .Select(m => new MenuTreeDto
            {
                Id = m.Id,
                CrudInfoId = m.CrudInfoId ?? 0,
                AllowAny = m.AllowAny,
                IsDirectory = m.MenuType == "dir",
                IsExpand = m.IsExpand,
                ParentId = m.ParentId,
                MenuCode = m.MenuCode,
                NameLtId = m.NameLtId,
                Names = names.GetValueOrDefault(m.NameLtId)?.Values ?? new Dictionary<string, string>(),
                MenuName = names.GetValueOrDefault(m.NameLtId)?.DisplayName ?? m.MenuCode,
                MenuUrl = m.RoutePath ?? "",
                MenuIcon = m.IconName ?? ""
            })
            .ToList();

        var ids = nodes.Select(n => n.Id).ToHashSet();
        var byParent = nodes.ToLookup(n => n.ParentId);
        foreach (var n in nodes)
            n.Children = byParent[n.Id].ToList();

        return nodes.Where(n => n.ParentId == 0 || !ids.Contains(n.ParentId)).ToList();
    }
}
