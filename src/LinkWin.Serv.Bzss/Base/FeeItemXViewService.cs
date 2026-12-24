using LinkWin.Core.Localization;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class FeeItemXViewService(IFeeItemXViewRepository repo, ILangTextService texts) : IFeeItemXViewService
{
    public async Task<PagedResult<FeeItemChoiceDto>> ChoicesAsync(PagedQuery q, CancellationToken ct)
    {
        var (total, rows) = await repo.ChoicesAsync(q.Page, q.Size, ct);
        var ids = rows.SelectMany(x => new int?[] { x.NameLtId, x.FeeUnitNameLtId }).OfType<int>().Distinct();
        var names = await texts.GetListAsync(ids, ct);
        var items = rows.Select(row =>
        {
            var item = row.Adapt<FeeItemChoiceDto>();
            if (names.TryGetValue(row.NameLtId, out var fee))
            {
                item.DisplayName = fee.DisplayName;
                item.Names = fee.Values;
            }
            if (row.FeeUnitNameLtId is int id && names.TryGetValue(id, out var unit))
            {
                item.FeeUnitDisplayName = unit.DisplayName;
                item.FeeUnitNames = unit.Values;
            }
            return item;
        }).ToList();
        return new PagedResult<FeeItemChoiceDto> { Total = total, Items = items };
    }

    private async Task<List<FeeItemXViewDto>> ResolveAsync(List<LinkWin.Ent.Bzss.Base.FeeItemXView> rows, CancellationToken ct)
    {
        var ids = rows.SelectMany(x => new[] { x.ServKindNameLtId, x.ServTypeNameLtId, x.ServItemNameLtId, x.FeeItemNameLtId, x.FeeUnitNameLtId })
            .OfType<int>().Distinct();
        var names = await texts.GetListAsync(ids, ct);
        var items = rows.Adapt<List<FeeItemXViewDto>>();
        foreach (var item in items)
        {
            if (item.ServKindNameLtId is int id0 && names.TryGetValue(id0, out var text0))
            {
                item.ServKindDisplayName = text0.DisplayName;
                item.ServKindNames = text0.Values;
            }
            if (item.ServTypeNameLtId is int id1 && names.TryGetValue(id1, out var text1))
            {
                item.ServTypeDisplayName = text1.DisplayName;
                item.ServTypeNames = text1.Values;
            }
            if (item.ServItemNameLtId is int serviceId && names.TryGetValue(serviceId, out var service))
            {
                item.ServItemDisplayName = service.DisplayName;
                item.ServItemNames = service.Values;
            }
            if (item.FeeItemNameLtId is int id2 && names.TryGetValue(id2, out var text2))
            {
                item.FeeItemDisplayName = text2.DisplayName;
                item.FeeItemNames = text2.Values;
            }
            if (item.FeeUnitNameLtId is int id3 && names.TryGetValue(id3, out var text3))
            {
                item.FeeUnitDisplayName = text3.DisplayName;
                item.FeeUnitNames = text3.Values;
            }
        }
        return items;
    }

    public async Task<FeeItemXViewDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await repo.GetAsync(id, ct);
        return e == null ? null : (await ResolveAsync([e], ct))[0];
    }

    public async Task<PagedResult<FeeItemXViewDto>> PageAsync(FeeItemXQueryDto q, CancellationToken ct = default)
    {
        if (q.QuoteSide != null && (q.QuoteSide is not ("buy" or "sale")
            || q.ServKindId is not > 0 || q.ServTypeId is not >= 0 || q.ServNameId is not > 0))
            throw new BusinessException("请选择有效的报价方向、业务类型、业务子类和产品服务");
        var (total, items) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServKindId, q.ServTypeId, q.ServItemId, ct, q.QuoteSide, q.ServNameId);
        return new PagedResult<FeeItemXViewDto>
        {
            Total = total,
            Items = await ResolveAsync(items, ct)
        };
    }
}
