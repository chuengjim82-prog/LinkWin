using LinkWin.Repository;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repo.Bzss.FinsXs;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsXs;
using Mapster;

namespace LinkWin.Serv.Bzss.FinsXs;

public partial class BjInfoService : IBjInfoService
{
    private readonly IBjInfoRepository _repo;

    public BjInfoService(IBjInfoRepository repo)
    {
        _repo = repo;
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
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
