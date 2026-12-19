using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class CrudMenuService : ICrudMenuService
{
    private readonly ICrudMenuRepository _repo;

    public CrudMenuService(ICrudMenuRepository repo)
    {
        _repo = repo;
    }

    public async Task<CrudMenuDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<CrudMenuDto>();
    }

    public async Task<PagedResult<CrudMenuDto>> PageAsync(CrudMenuQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.All, ct);
        return new PagedResult<CrudMenuDto>
        {
            Total = total,
            Items = items.Adapt<List<CrudMenuDto>>()
        };
    }

    // 层级校验和事务写入见 CrudMenuService.Extensions.cs。
}
