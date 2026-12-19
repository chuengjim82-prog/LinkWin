using LinkWin.Core.Dtos;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public class SuppCustPortService : ISuppCustPortService
{
    private readonly ISuppCustPortRepository _repo;

    public SuppCustPortService(ISuppCustPortRepository repo) => _repo = repo;

    public async Task<PagedResult<SuppCustPortDto>> PageAsync(SuppCustPortQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<SuppCustPortDto>
        {
            Total = total,
            Items = items.Adapt<List<SuppCustPortDto>>()
        };
    }
}
