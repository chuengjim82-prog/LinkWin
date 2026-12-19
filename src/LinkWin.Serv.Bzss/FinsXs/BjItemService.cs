using LinkWin.Repository;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repo.Bzss.FinsXs;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsXs;
using Mapster;

namespace LinkWin.Serv.Bzss.FinsXs;

public partial class BjItemService(IBjItemRepository repo, IBjInfoRepository quotes,
    IServ3NameRepository products) : IBjItemService
{
    private readonly IBjItemRepository _repo = repo;

    private async Task ValidateServicesAsync(BjItem row)
    {
        var quote = await quotes.GetAsync(row.XsBjInfoId)
            ?? throw new BusinessException("销售报价单不存在", ApiCodes.NotFound);
        var product = await products.GetAsync(row.ServNameId);
        if (product == null || !product.IsActived || !product.IsSale || product.ServKindId != quote.ServKindId)
            throw new BusinessException("请选择报价单业务类型下已启用且可销售的产品服务");
    }

    public async Task<BjItemDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<BjItemDto>();
    }

    public async Task<PagedResult<BjItemDto>> PageAsync(BjItemQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.XsBjInfoId, ct);
        return new PagedResult<BjItemDto>
        {
            Total = total,
            Items = items.Adapt<List<BjItemDto>>()
        };
    }

    public async Task<long> CreateAsync(BjItemCreateDto dto)
    {
        var row = dto.Adapt<BjItem>();
        await ValidateServicesAsync(row);
        return await _repo.InsertAsync(row);
    }

    public async Task UpdateAsync(long id, BjItemUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        if (dto.XsBjInfoId != e.XsBjInfoId) throw new BusinessException("不能更换明细所属的报价单");
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await ValidateServicesAsync(e);
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
