using LinkWin.Core.Localization;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv3NameViewService : IServ3NameViewService
{
    private readonly IServ3NameViewRepository _repo;

    private readonly ILanguageResourceService _texts;

    private async Task<List<Serv3NameViewDto>> ResolveAsync(List<Serv3NameViewDto> rows, CancellationToken ct)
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

    public Serv3NameViewService(IServ3NameViewRepository repo, ILanguageResourceService texts)
    {
        _repo = repo;
        _texts = texts;
    }

    public async Task<Serv3NameViewDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : (await ResolveAsync([e.Adapt<Serv3NameViewDto>()], ct))[0];
    }

    public async Task<PagedResult<Serv3NameViewDto>> PageAsync(PagedQuery q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<Serv3NameViewDto>
        {
            Total = total,
            Items = await ResolveAsync(items.Adapt<List<Serv3NameViewDto>>(), ct)
        };
    }
}
