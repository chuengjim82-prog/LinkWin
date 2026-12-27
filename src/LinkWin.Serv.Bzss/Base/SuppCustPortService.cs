using LinkWin.Core.Localization;
using LinkWin.Service.Localization;
using LinkWin.Core.Dtos;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public class SuppCustPortService(ISuppCustPortRepository repo, ILangTextService texts) : ISuppCustPortService
{
    public async Task<PagedResult<SuppCustPortDto>> PageAsync(SuppCustPortQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<SuppCustPortDto>
        {
            Total = total,
            Items = await DataNames.ResolveAsync(texts, items.Adapt<List<SuppCustPortDto>>(), ct, x => x.NameCn)
        };
    }
}
