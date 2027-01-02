using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class ServicesService(IServicesRepository _repo, IServ3NameRepository products,
    IServ4ItemRepository items, IServ1KindRepository kinds, IServ2TypeRepository types) : IServicesService
{
    public async Task<ServicesDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<ServicesDto>();
    }

    public async Task<PagedResult<ServicesDto>> PageAsync(ServicesQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServItemId, q.ServNameId, ct);
        return new PagedResult<ServicesDto>
        {
            Total = total,
            Items = items.Adapt<List<ServicesDto>>()
        };
    }

    // 供下单时复制为独立服务明细，历史订单不通过此方法重新计算。
    public async Task<List<OrderServicePartDto>> ExpandAsync(int servKindId, int servNameId, int? servTypeId, CancellationToken ct = default)
    {
        var kind = await kinds.GetAsync(servKindId, ct);
        if (kind == null || !kind.IsActived) throw new BusinessException("业务类型不可用");
        if (servTypeId.HasValue)
        {
            var type = await types.GetAsync(servTypeId.Value, ct);
            if (type == null || !type.IsActived || type.ServKindId != kind.Id)
                throw new BusinessException("业务子类不可用或与业务类型不匹配");
        }
        else if (kind.Code is "HY" or "LY")
            throw new BusinessException("海运和陆运必须选择业务子类");

        var product = await products.GetAsync(servNameId, ct);
        if (product == null || !product.IsActived || !product.IsSale || product.ServKindId != kind.Id)
            throw new BusinessException("销售产品不可用或与业务类型不匹配");

        var rows = await _repo.ActivePartsAsync(servNameId, ct);
        if (rows.Count == 0) throw new BusinessException("产品尚未配置启用的基础服务");
        if (rows.Any(x => !x.SortIndex.HasValue) || rows.Select(x => x.SortIndex).Distinct().Count() != rows.Count)
            throw new BusinessException("产品服务执行顺序缺失或重复");
        var ids = rows.Select(x => x.ServItemId).ToArray();
        if (await _repo.CountAvailableAsync(kind.Id, ids, ct) != rows.Count)
            throw new BusinessException("产品包含重复、不可用或业务类型不匹配的基础服务");
        return rows.Select(x => new OrderServicePartDto(x.ServItemId, x.SortIndex!.Value)).ToList();
    }

    public Task AppendAsync(int servNameId, int[] servItemIds)
    {
        if (servItemIds is not { Length: > 0 }) throw new BusinessException("请至少选择一项基础服务");
        return products.AppendPartsAsync(servNameId, servItemIds);
    }

    public async Task<int> CreateAsync(ServicesWriteDto dto)
    {
        var row = dto.Adapt<Services>();
        await ValidateAsync(row);
        return await _repo.InsertAsync(row);
    }

    public async Task UpdateAsync(int id, ServicesWriteDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        if (dto.ServNameId != e.ServNameId) throw new BusinessException("不能修改组成所属的产品");
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await ValidateAsync(e);
        await _repo.UpdateAsync(e, before);
    }

    private async Task ValidateAsync(Services row)
    {
        var product = await products.GetAsync(row.ServNameId) ?? throw new BusinessException("产品服务不存在");
        var item = await items.GetAsync(row.ServItemId) ?? throw new BusinessException("基础服务不存在");
        if (product.ServKindId != item.ServKindId)
            throw new BusinessException("产品和基础服务必须属于同一业务类型");
        if (!row.IsActived) return;
        await kinds.RequireKindAsync(product.ServKindId, true);
        if (!product.IsActived || !item.IsActived)
            throw new BusinessException("产品或基础服务已停用");
        if (row.SortIndex == null) throw new BusinessException("请填写执行顺序");
        if (await _repo.HasConflictAsync(row))
            throw new BusinessException("该产品的启用组成中已存在相同的基础服务或执行顺序");
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);
}
