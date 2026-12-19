using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class ServicesViewService : IServicesViewService
{
    private readonly IServicesViewRepository _repo;

    public ServicesViewService(IServicesViewRepository repo)
    {
        _repo = repo;
    }

    public async Task<ServicesViewDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<ServicesViewDto>();
    }

    public async Task<PagedResult<ServicesViewDto>> PageAsync(ServicesQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServItemId, q.ServNameId, ct);
        return new PagedResult<ServicesViewDto>
        {
            Total = total,
            Items = items.Adapt<List<ServicesViewDto>>()
        };
    }
}
