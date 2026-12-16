using LinkWin.Repository;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repo.Bzss.FinsXs;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsXs;
using Mapster;

namespace LinkWin.Serv.Bzss.FinsXs;

public partial class BjTplItemService(IBjTplItemRepository repo, IBjTplInfoRepository templates,
    IServ2TypeRepository types, IServ3NameRepository products) : IBjTplItemService
{
    private readonly IBjTplItemRepository _repo = repo;

    private async Task ValidateServicesAsync(BjTplItem row)
    {
        var template = await templates.GetAsync(row.XsBjTplId)
            ?? throw new BusinessException("销售报价模板不存在", 404);
        var type = await types.GetAsync(row.ServTypeId);
        if (type == null || !type.IsActived || type.ServKindId != template.ServKindId)
            throw new BusinessException("请选择模板业务类型下已启用的业务子类型");
        var product = await products.GetAsync(row.ServNameId);
        if (product == null || !product.IsActived || !product.IsSale || product.ServKindId != template.ServKindId)
            throw new BusinessException("请选择模板业务类型下已启用且可销售的产品服务");
    }

    public async Task<BjTplItemDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<BjTplItemDto>();
    }

    public async Task<PagedResult<BjTplItemDto>> PageAsync(BjTplItemQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.XsBjTplId);
        return new PagedResult<BjTplItemDto>
        {
            Total = total,
            Items = items.Adapt<List<BjTplItemDto>>()
        };
    }

    public async Task<long> CreateAsync(BjTplItemCreateDto dto)
    {
        var row = dto.Adapt<BjTplItem>();
        await ValidateServicesAsync(row);
        return await _repo.InsertAsync(row);
    }

    public async Task UpdateAsync(long id, BjTplItemUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        if (dto.XsBjTplId != e.XsBjTplId) throw new BusinessException("不能更换明细所属的报价模板");
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await ValidateServicesAsync(e);
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
