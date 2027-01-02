using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using Mapster;
using LinkWin.Core.Localization;

namespace LinkWin.Serv.Base.Auth;

public partial class UserService : IUserService
{
    private readonly IUserRepository _repo;

    private readonly ILanguageResourceService _languages;

    public UserService(IUserRepository repo, ILanguageResourceService languages)
    {
        _repo = repo;
        _languages = languages;
    }

    public Task SetMyAvatarAsync(int avatarId, CancellationToken ct)
    {
        if (avatarId <= 0) throw new BusinessException("请选择有效的头像文件");
        return _repo.SetMyAvatarAsync(avatarId, ct);
    }

    public async Task<UserDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        if (e == null) return null;
        var dto = e.Adapt<UserDto>();
        await FillLanguagesAsync([dto], ct);
        return dto;
    }

    public async Task<PagedResult<UserDto>> PageAsync(UserQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        var users = items.Adapt<List<UserDto>>();
        await FillLanguagesAsync(users, ct);
        return new PagedResult<UserDto>
        {
            Total = total,
            Items = users
        };
    }

    private async Task FillLanguagesAsync(List<UserDto> users, CancellationToken ct)
    {
        var links = await _repo.Links(users.Select(x=>x.Id).ToArray(),ct);
        var names = await _languages.ResolveDisplayNamesAsync(links.SelectMany(l => l.Apps.Select(a => (a.TextId, a.TextCn)))
            .Concat(links.Where(l=>l.DepartmentText.HasValue).Select(l => (l.DepartmentText!.Value, l.DepartmentCn))),ct);
        foreach (var row in users)
        {
            var link = links.Single(l=>l.UserId==row.Id);
            row.EmployeeId = link.EmployeeId;
            row.EmployeeName = link.EmployeeName;
            row.CompanyName = link.CompanyName;
            row.DepartmentName = names.GetValueOrDefault(link.DepartmentText??0);
            row.GrantedApps = row.IsAdmin ? "全部应用" : string.Join("、",link.Apps.Select(a=>names.GetValueOrDefault(a.TextId)??a.Code));
        }
        if (!users.Any(x => x.Language.HasValue)) return;
        var labels = (await _languages.GetLanguagesAsync(ct)).ToDictionary(x => x.Language, x => x.LangName);
        foreach (var user in users)
            if (user.Language is int id)
                user.LanguageName = labels.GetValueOrDefault(id) ?? "已停用（跟随系统）";
    }

    // CreateAsync / UpdateAsync 含密码哈希，见 UserService.Extensions.cs
    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);
}
