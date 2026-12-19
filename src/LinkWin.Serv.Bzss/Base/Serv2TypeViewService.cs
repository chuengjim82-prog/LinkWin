using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv2TypeViewService : IServ2TypeViewService
{
    private readonly IServ2TypeViewRepository _repo;

    public Serv2TypeViewService(IServ2TypeViewRepository repo)
    {
        _repo = repo;
    }

    public async Task<Serv2TypeViewDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<Serv2TypeViewDto>();
    }

    public async Task<PagedResult<Serv2TypeViewDto>> PageAsync(PagedQuery q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<Serv2TypeViewDto>
        {
            Total = total,
            Items = items.Adapt<List<Serv2TypeViewDto>>()
        };
    }
}
