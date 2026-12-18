using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class FeeUnitService : IFeeUnitService
{
    private readonly IFeeUnitRepository _repo;

    public FeeUnitService(IFeeUnitRepository repo)
    {
        _repo = repo;
    }

    public async Task<FeeUnitDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<FeeUnitDto>();
    }

    public async Task<PagedResult<FeeUnitDto>> PageAsync(FeeUnitQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword);
        return new PagedResult<FeeUnitDto>
        {
            Total = total,
            Items = items.Adapt<List<FeeUnitDto>>()
        };
    }

    public Task<long> CreateAsync(FeeUnitCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<FeeUnit>());

    public async Task UpdateAsync(long id, FeeUnitUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
