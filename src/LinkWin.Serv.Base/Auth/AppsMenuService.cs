using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class AppsMenuService : IAppsMenuService
{
    private readonly IAppsMenuRepository _repo;

    public AppsMenuService(IAppsMenuRepository repo)
    {
        _repo = repo;
    }

    public async Task<AppsMenuDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<AppsMenuDto>();
    }

    public async Task<PagedResult<AppsMenuDto>> PageAsync(AppsMenuQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.All, ct);
        return new PagedResult<AppsMenuDto>
        {
            Total = total,
            Items = items.Adapt<List<AppsMenuDto>>()
        };
    }

    // 层级校验和事务写入见 AppsMenuService.Extensions.cs。
}
