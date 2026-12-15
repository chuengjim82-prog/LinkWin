using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class ServCostService : IServCostService
{
    private readonly IServCostRepository _repo;

    public ServCostService(IServCostRepository repo)
    {
        _repo = repo;
    }

    public async Task<ServCostDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<ServCostDto>();
    }

    public async Task<PagedResult<ServCostDto>> PageAsync(ServCostQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServTypeId);
        return new PagedResult<ServCostDto>
        {
            Total = total,
            Items = items.Adapt<List<ServCostDto>>()
        };
    }

    public Task<long> CreateAsync(ServCostCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<ServCost>());

    public async Task UpdateAsync(long id, ServCostUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
