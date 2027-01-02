using LinkWin.Repository;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repo.Bzss.FinsXs;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsXs;
using Mapster;

namespace LinkWin.Serv.Bzss.FinsXs;

public partial class BjTplInfoService : IBjTplInfoService
{
    private readonly IBjTplInfoRepository _repo;

    private readonly IBjTplItemRepository _items;
    private readonly IServ2TypeRepository _types;
    private readonly IServ3NameRepository _products;

    public BjTplInfoService(IBjTplInfoRepository repo, IBjTplItemRepository items, IServ2TypeRepository types,
        IServ3NameRepository products)
    {
        _repo = repo;
        _items = items;
        _types = types;
        _products = products;
    }

    public async Task<BjTplInfoDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<BjTplInfoDto>();
    }

    public async Task<PagedResult<BjTplInfoDto>> PageAsync(BjTplInfoQueryDto q, CancellationToken ct = default)
    {
        if (q.ServKindId is <= 0 || q.ServTypeId is <= 0) throw new BusinessException("业务类型和子类型编号必须为正整数");
        var dates = BjSearch.ParseDateRange(q.CreatedFrom, q.CreatedTo, "创建日期");
        var filter = new BjTemplateFilter(BjSearch.NormalizeCodes(q.BjCodes, "模板单号"),
            q.BjName, q.ServKindId, q.ServTypeId, q.IsActived, q.CreatorNic, q.Remark, dates.From, dates.Before);
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, filter, ct);
        return new PagedResult<BjTplInfoDto>
        {
            Total = total,
            Items = items.Adapt<List<BjTplInfoDto>>()
        };
    }

    public async Task<int> CreateAsync(BjTplInfoCreateDto dto)
    {
        await BjServiceType.ValidateProductAsync(_products, dto.ServKindId, dto.ServNameId, false);
        dto.ServTypeId = await BjServiceType.NormalizeAsync(_types, dto.ServKindId, dto.ServTypeId);
        return await _repo.InsertAsync(dto.Adapt<BjTplInfo>());
    }

    public async Task UpdateAsync(int id, BjTplInfoUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        if (dto.ServKindId != e.ServKindId && await _items.HasItemsAsync(id))
            throw new BusinessException("模板已有报价明细，不能更换业务类型");
        await BjServiceType.ValidateProductAsync(_products, dto.ServKindId, dto.ServNameId, false);
        dto.ServTypeId = await BjServiceType.NormalizeAsync(_types, dto.ServKindId, dto.ServTypeId);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);
}
