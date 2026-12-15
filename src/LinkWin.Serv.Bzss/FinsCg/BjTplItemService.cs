using LinkWin.Repository;
using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repo.Bzss.FinsCg;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;
using Mapster;

namespace LinkWin.Serv.Bzss.FinsCg;

public partial class BjTplItemService : IBjTplItemService
{
    private readonly IBjTplItemRepository _repo;

    public BjTplItemService(IBjTplItemRepository repo)
    {
        _repo = repo;
    }

    public async Task<BjTplItemDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<BjTplItemDto>();
    }

    public async Task<PagedResult<BjTplItemDto>> PageAsync(BjTplItemQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.CgBjTplId);
        return new PagedResult<BjTplItemDto>
        {
            Total = total,
            Items = items.Adapt<List<BjTplItemDto>>()
        };
    }

    public Task<long> CreateAsync(BjTplItemCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<BjTplItem>());

    public async Task UpdateAsync(long id, BjTplItemUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
