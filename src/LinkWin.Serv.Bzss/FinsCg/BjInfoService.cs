using LinkWin.Repository;
using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repo.Bzss.FinsCg;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;
using Mapster;

namespace LinkWin.Serv.Bzss.FinsCg;

public partial class BjInfoService : IBjInfoService
{
    private readonly IBjInfoRepository _repo;

    private readonly IBjItemRepository _items;

    public BjInfoService(IBjInfoRepository repo, IBjItemRepository items)
    {
        _repo = repo;
        _items = items;
    }

    public async Task<BjInfoDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<BjInfoDto>();
    }

    public async Task<PagedResult<BjInfoDto>> PageAsync(BjInfoQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword);
        return new PagedResult<BjInfoDto>
        {
            Total = total,
            Items = items.Adapt<List<BjInfoDto>>()
        };
    }

    public Task<long> CreateAsync(BjInfoCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<BjInfo>());

    public async Task UpdateAsync(long id, BjInfoUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        if (dto.ServKindId != e.ServKindId && await _items.HasItemsAsync(id))
            throw new BusinessException("报价单已有报价明细，不能更换业务类型");
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
