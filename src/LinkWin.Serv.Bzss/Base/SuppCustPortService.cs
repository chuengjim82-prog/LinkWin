using LinkWin.Core.Localization;
using LinkWin.Service.Localization;
using LinkWin.Core.Dtos;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public class SuppCustPortService(ISuppCustPortRepository repo, ILanguageResourceService texts) : ISuppCustPortService
{
    public async Task<PagedResult<SuppCustPortDto>> PageAsync(SuppCustPortQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        var rows = await DataNames.ResolveAsync(texts, items.Adapt<List<SuppCustPortDto>>(), ct, x => x.Code);
        foreach (var row in rows)
        {
            row.NameCn = row.Names.GetValueOrDefault("zh") ?? "";
            row.NameEn = row.Names.GetValueOrDefault("en") ?? "";
            row.NameLc = row.Names.GetValueOrDefault("ar") ?? "";
        }
        return new PagedResult<SuppCustPortDto> { Total = total, Items = rows };
    }
}
