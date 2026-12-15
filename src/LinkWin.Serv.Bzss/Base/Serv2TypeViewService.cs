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

    public async Task<Serv2TypeViewDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<Serv2TypeViewDto>();
    }

    public async Task<PagedResult<Serv2TypeViewDto>> PageAsync(PagedQuery q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword);
        return new PagedResult<Serv2TypeViewDto>
        {
            Total = total,
            Items = items.Adapt<List<Serv2TypeViewDto>>()
        };
    }
}
