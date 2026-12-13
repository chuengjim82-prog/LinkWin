using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Base;
using LinkWin.Repo.Base.Base;
using Mapster;

namespace LinkWin.Serv.Base.Base;

public partial class ServTypeViewService : IServTypeViewService
{
    private readonly IServTypeViewRepository _repo;

    public ServTypeViewService(IServTypeViewRepository repo)
    {
        _repo = repo;
    }

    public async Task<ServTypeViewDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<ServTypeViewDto>();
    }

    public async Task<PagedResult<ServTypeViewDto>> PageAsync(PagedQuery q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword);
        return new PagedResult<ServTypeViewDto>
        {
            Total = total,
            Items = items.Adapt<List<ServTypeViewDto>>()
        };
    }
}
