using LinkWin.Repository;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repo.Bzss.FinsXs;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsXs;
using Mapster;

namespace LinkWin.Serv.Bzss.FinsXs;

public partial class BjInfoService : IBjInfoService
{
    private readonly IBjInfoRepository _repo;

    private readonly IBjItemRepository _items;
    private readonly IServ2TypeRepository _types;
    private readonly IServ3NameRepository _products;

    public BjInfoService(IBjInfoRepository repo, IBjItemRepository items, IServ2TypeRepository types,
        IServ3NameRepository products)
    {
        _repo = repo;
        _items = items;
        _types = types;
        _products = products;
    }

    public async Task<BjInfoDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<BjInfoDto>();
    }

    public async Task<PagedResult<BjInfoDto>> PageAsync(BjInfoQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<BjInfoDto>
        {
            Total = total,
            Items = items.Adapt<List<BjInfoDto>>()
        };
    }

    public async Task<int> CreateAsync(BjInfoCreateDto dto)
    {
        await BjServiceType.ValidateProductAsync(_products, dto.ServKindId, dto.ServNameId, false);
        dto.ServTypeId = await BjServiceType.NormalizeAsync(_types, dto.ServKindId, dto.ServTypeId);
        return await _repo.InsertAsync(dto.Adapt<BjInfo>());
    }

    public async Task UpdateAsync(int id, BjInfoUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        if (dto.ServKindId != e.ServKindId && await _items.HasItemsAsync(id))
            throw new BusinessException("报价单已有报价明细，不能更换业务类型");
        await BjServiceType.ValidateProductAsync(_products, dto.ServKindId, dto.ServNameId, false);
        dto.ServTypeId = await BjServiceType.NormalizeAsync(_types, dto.ServKindId, dto.ServTypeId);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);
}
