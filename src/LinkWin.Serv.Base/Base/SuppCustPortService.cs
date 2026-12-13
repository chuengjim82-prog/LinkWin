using LinkWin.Repo.Base.Base;
using LinkWin.Dtos.Base.Base;
using Mapster;

namespace LinkWin.Serv.Base.Base;

public class SuppCustPortService : ISuppCustPortService
{
    private readonly ISuppCustPortRepository _repo;

    public SuppCustPortService(ISuppCustPortRepository repo) => _repo = repo;

    public async Task<PagedResult<SuppCustPortDto>> PageAsync(SuppCustPortQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword);
        return new PagedResult<SuppCustPortDto>
        {
            Total = total,
            Items = items.Adapt<List<SuppCustPortDto>>()
        };
    }
}
