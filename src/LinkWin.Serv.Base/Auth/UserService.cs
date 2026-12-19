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

    private readonly ILangTextService _languages;

    public UserService(IUserRepository repo, ILangTextService languages)
    {
        _repo = repo;
        _languages = languages;
    }

    public async Task<UserDto?> GetAsync(long id, CancellationToken ct = default)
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
        if (!users.Any(x => x.Language.HasValue)) return;
        var labels = (await _languages.GetLanguagesAsync(ct)).ToDictionary(x => x.Language, x => x.LangName);
        foreach (var user in users)
            if (user.Language is long id)
                user.LanguageName = labels.GetValueOrDefault(id) ?? "已停用（跟随系统）";
    }

    // CreateAsync / UpdateAsync 含密码哈希，见 UserService.Extensions.cs
    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
