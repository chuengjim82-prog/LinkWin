using LinkWin.Repository;
using LinkWin.Ent.Base.Base;
using LinkWin.Repo.Base.Base;
using LinkWin.Dtos.Base.Base;
using Mapster;

namespace LinkWin.Serv.Base.Base;

public partial class CountryService : ICountryService
{
    private readonly ICountryRepository _repo;

    public CountryService(ICountryRepository repo)
    {
        _repo = repo;
    }

    public async Task<CountryDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<CountryDto>();
    }

    public async Task<PagedResult<CountryDto>> PageAsync(CountryQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<CountryDto>
        {
            Total = total,
            Items = items.Adapt<List<CountryDto>>()
        };
    }

    public Task<long> CreateAsync(CountryCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<Country>());

    public async Task UpdateAsync(long id, CountryUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
