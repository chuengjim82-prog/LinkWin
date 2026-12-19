using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv4ItemCostService : IServ4ItemCostService
{
    private readonly IServ4ItemCostRepository _repo;

    public Serv4ItemCostService(IServ4ItemCostRepository repo)
    {
        _repo = repo;
    }

    public async Task<Serv4ItemCostDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<Serv4ItemCostDto>();
    }

    public async Task<PagedResult<Serv4ItemCostDto>> PageAsync(Serv4ItemCostQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServItemId, ct);
        return new PagedResult<Serv4ItemCostDto>
        {
            Total = total,
            Items = items.Adapt<List<Serv4ItemCostDto>>()
        };
    }

    public Task<long> CreateAsync(Serv4ItemCostCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<Serv4ItemCost>());

    public async Task UpdateAsync(long id, Serv4ItemCostUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
