using LinkWin.Core.Localization;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv4ItemStatusViewService(IServ4ItemStatusViewRepository repo, ILangTextService texts) : IServ4ItemStatusViewService
{
    private async Task<List<Serv4ItemStatusViewDto>> ResolveAsync(List<LinkWin.Ent.Bzss.Base.Serv4ItemStatusView> rows, CancellationToken ct)
    {
        var names = await texts.GetListAsync(rows.SelectMany(x =>
            new[] { x.ServItemNameLtId, x.DefStatusNameLtId.GetValueOrDefault() }), ct);
        var items = rows.Adapt<List<Serv4ItemStatusViewDto>>();
        for (var i = 0; i < rows.Count; i++)
        {
            var row = rows[i];
            var item = items[i];
            if (names.TryGetValue(row.ServItemNameLtId, out var service))
            {
                item.ServItemDisplayName = service.DisplayName;
                item.ServItemNames = service.Values;
            }
            if (row.DefStatusNameLtId is int statusId && names.TryGetValue(statusId, out var name))
            {
                item.DefStatusDisplayName = name.DisplayName;
                item.DefStatusNames = name.Values;
            }
            else item.DefStatusDisplayName = row.Statuss ?? $"业务状态 #{item.DefStatusId}";
        }
        return items;
    }

    public async Task<Serv4ItemStatusViewDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await repo.GetAsync(id, ct);
        return e == null ? null : (await ResolveAsync([e], ct))[0];
    }

    public async Task<PagedResult<Serv4ItemStatusViewDto>> PageAsync(Serv4ItemStatusQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServItemId, ct);
        return new PagedResult<Serv4ItemStatusViewDto>
        {
            Total = total,
            Items = await ResolveAsync(items, ct)
        };
    }
}
