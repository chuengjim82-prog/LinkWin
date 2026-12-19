using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv4ItemCostViewService : IServ4ItemCostViewService
{
    private readonly IServ4ItemCostViewRepository _repo;

    public Serv4ItemCostViewService(IServ4ItemCostViewRepository repo)
    {
        _repo = repo;
    }

    public async Task<Serv4ItemCostViewDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<Serv4ItemCostViewDto>();
    }

    public async Task<PagedResult<Serv4ItemCostViewDto>> PageAsync(Serv4ItemCostQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServItemId, ct);
        return new PagedResult<Serv4ItemCostViewDto>
        {
            Total = total,
            Items = items.Adapt<List<Serv4ItemCostViewDto>>()
        };
    }
}
