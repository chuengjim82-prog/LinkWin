using LinkWin.Core.Localization;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class ServicesViewService : IServicesViewService
{
    private readonly IServicesViewRepository _repo;

    private readonly ILanguageResourceService _texts;

    private async Task<List<ServicesViewDto>> ResolveAsync(List<ServicesViewDto> rows, CancellationToken ct)
    {
        var names = await _texts.GetListAsync(rows.SelectMany(x => new[] { x.ServItemNameLtId, x.ServNameNameLtId }), ct);
        foreach (var row in rows)
        {
            if (names.TryGetValue(row.ServItemNameLtId, out var name0))
            {
                row.ServItemDisplayName = name0.DisplayName;
                row.ServItemNames = name0.Values;
            }
            if (names.TryGetValue(row.ServNameNameLtId, out var name1))
            {
                row.ServNameDisplayName = name1.DisplayName;
                row.ServNameNames = name1.Values;
            }
        }
        return rows;
    }

    public ServicesViewService(IServicesViewRepository repo, ILanguageResourceService texts)
    {
        _repo = repo;
        _texts = texts;
    }

    public async Task<ServicesViewDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : (await ResolveAsync([e.Adapt<ServicesViewDto>()], ct))[0];
    }

    public async Task<PagedResult<ServicesViewDto>> PageAsync(ServicesQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServItemId, q.ServNameId, ct);
        return new PagedResult<ServicesViewDto>
        {
            Total = total,
            Items = await ResolveAsync(items.Adapt<List<ServicesViewDto>>(), ct)
        };
    }
}
