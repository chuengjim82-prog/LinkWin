using LinkWin.Repository;
using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repo.Bzss.FinsCg;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;
using Mapster;

namespace LinkWin.Serv.Bzss.FinsCg;

public partial class BjTplInfoService : IBjTplInfoService
{
    private readonly IBjTplInfoRepository _repo;

    public BjTplInfoService(IBjTplInfoRepository repo)
    {
        _repo = repo;
    }

    public async Task<BjTplInfoDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<BjTplInfoDto>();
    }

    public async Task<PagedResult<BjTplInfoDto>> PageAsync(BjTplInfoQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword);
        return new PagedResult<BjTplInfoDto>
        {
            Total = total,
            Items = items.Adapt<List<BjTplInfoDto>>()
        };
    }

    public Task<long> CreateAsync(BjTplInfoCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<BjTplInfo>());

    public async Task UpdateAsync(long id, BjTplInfoUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
