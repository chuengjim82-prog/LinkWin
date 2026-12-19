using LinkWin.Repository;
using LinkWin.Ent.Base.Base;
using LinkWin.Repo.Base.Base;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Base;
using Mapster;

namespace LinkWin.Serv.Base.Base;

public partial class CurrencyService : ICurrencyService
{
    private readonly ICurrencyRepository _repo;

    public CurrencyService(ICurrencyRepository repo)
    {
        _repo = repo;
    }

    public async Task<CurrencyDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<CurrencyDto>();
    }

    public async Task<PagedResult<CurrencyDto>> PageAsync(CurrencyQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<CurrencyDto>
        {
            Total = total,
            Items = items.Adapt<List<CurrencyDto>>()
        };
    }

    public Task<long> CreateAsync(CurrencyCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<Currency>());

    public async Task UpdateAsync(long id, CurrencyUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
