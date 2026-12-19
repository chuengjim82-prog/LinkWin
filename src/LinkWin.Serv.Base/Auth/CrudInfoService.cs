using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class CrudInfoService : ICrudInfoService
{
    private readonly ICrudInfoRepository _repo;

    public CrudInfoService(ICrudInfoRepository repo)
    {
        _repo = repo;
    }

    public async Task<CrudInfoDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<CrudInfoDto>();
    }

    public async Task<PagedResult<CrudInfoDto>> PageAsync(CrudInfoQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.All, ct);
        return new PagedResult<CrudInfoDto>
        {
            Total = total,
            Items = items.Adapt<List<CrudInfoDto>>()
        };
    }

    // 层级校验和事务写入见 CrudInfoService.Extensions.cs。
}
