using LinkWin.Core.Localization;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv4ItemCostViewService(IServ4ItemCostViewRepository repo, ILanguageResourceService texts) : IServ4ItemCostViewService
{
    private async Task<List<Serv4ItemCostViewDto>> ResolveAsync(List<LinkWin.Ent.Bzss.Base.Serv4ItemCostView> rows, CancellationToken ct)
    {
        var names = await texts.GetListAsync(rows.SelectMany(x =>
            new[] { x.ServItemNameLtId, x.FeeItemNameLtId, x.FeeUnitNameLtId.GetValueOrDefault(),
                x.ServStatusNameLtId.GetValueOrDefault() }), ct);
        var items = rows.Adapt<List<Serv4ItemCostViewDto>>();
        for (var i = 0; i < rows.Count; i++)
        {
            var row = rows[i];
            var item = items[i];
            if (names.TryGetValue(row.ServItemNameLtId, out var service))
            {
                item.ServItemDisplayName = service.DisplayName;
                item.ServItemNames = service.Values;
            }
            if (row.ServStatusNameLtId is int statusId && names.TryGetValue(statusId, out var status))
            {
                item.ServStatusDisplayName = status.DisplayName;
                item.ServStatusNames = status.Values;
            }
            if (row.FeeUnitNameLtId is int unitId && names.TryGetValue(unitId, out var unit))
                item.FeeItemUnit = unit.DisplayName;
            if (!names.TryGetValue(row.FeeItemNameLtId, out var name))
            {
                item.FeeItemDisplayName = $"收支项目 #{item.FeeItemId}";
                continue;
            }
            item.FeeItemDisplayName = name.DisplayName;
            item.FeeItemNames = name.Values;
        }
        return items;
    }

    public async Task<Serv4ItemCostViewDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await repo.GetAsync(id, ct);
        return e == null ? null : (await ResolveAsync([e], ct))[0];
    }

    public async Task<PagedResult<Serv4ItemCostViewDto>> PageAsync(Serv4ItemCostQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServKindId, q.ServItemId, ct);
        return new PagedResult<Serv4ItemCostViewDto>
        {
            Total = total,
            Items = await ResolveAsync(items, ct)
        };
    }
}
