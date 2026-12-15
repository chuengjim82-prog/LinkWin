using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv3NameViewService : IServ3NameViewService
{
    private readonly IServ3NameViewRepository _repo;

    public Serv3NameViewService(IServ3NameViewRepository repo)
    {
        _repo = repo;
    }

    public async Task<Serv3NameViewDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<Serv3NameViewDto>();
    }

    public async Task<PagedResult<Serv3NameViewDto>> PageAsync(PagedQuery q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword);
        return new PagedResult<Serv3NameViewDto>
        {
            Total = total,
            Items = items.Adapt<List<Serv3NameViewDto>>()
        };
    }
}
