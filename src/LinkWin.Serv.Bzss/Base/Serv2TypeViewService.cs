using LinkWin.Core.Localization;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv2TypeViewService : IServ2TypeViewService
{
    private readonly IServ2TypeViewRepository _repo;

    private readonly ILanguageResourceService _texts;

    private async Task<List<Serv2TypeViewDto>> ResolveAsync(List<Serv2TypeViewDto> rows, CancellationToken ct)
    {
        var names = await _texts.GetListAsync(rows.SelectMany(x => new[] { x.NameLtId, x.ServKindNameLtId }), ct);
        foreach (var row in rows)
        {
            if (names.TryGetValue(row.NameLtId, out var name0))
            {
                row.DisplayName = name0.DisplayName;
                row.Names = name0.Values;
            }
            if (names.TryGetValue(row.ServKindNameLtId, out var name1))
            {
                row.ServKindDisplayName = name1.DisplayName;
                row.ServKindNames = name1.Values;
            }
        }
        return rows;
    }

    public Serv2TypeViewService(IServ2TypeViewRepository repo, ILanguageResourceService texts)
    {
        _repo = repo;
        _texts = texts;
    }

    public async Task<Serv2TypeViewDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : (await ResolveAsync([e.Adapt<Serv2TypeViewDto>()], ct))[0];
    }

    public async Task<PagedResult<Serv2TypeViewDto>> PageAsync(PagedQuery q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<Serv2TypeViewDto>
        {
            Total = total,
            Items = await ResolveAsync(items.Adapt<List<Serv2TypeViewDto>>(), ct)
        };
    }
}
