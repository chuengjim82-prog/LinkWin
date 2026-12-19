using LinkWin.Repository;
using LinkWin.Ent.Base.Base;
using LinkWin.Repo.Base.Base;
using LinkWin.Dtos.Base.Base;
using Mapster;

namespace LinkWin.Serv.Base.Base;

public partial class CityService : ICityService
{
    private readonly ICityRepository _repo;

    public CityService(ICityRepository repo)
    {
        _repo = repo;
    }

    public async Task<CityDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<CityDto>();
    }

    public async Task<PagedResult<CityDto>> PageAsync(CityQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.CountryId, ct);
        return new PagedResult<CityDto>
        {
            Total = total,
            Items = items.Adapt<List<CityDto>>()
        };
    }

    public Task<long> CreateAsync(CityCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<City>());

    public async Task UpdateAsync(long id, CityUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
