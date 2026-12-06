using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class CurrencyService : ICurrencyService
{
    private readonly ICurrencyRepository _repo;

    public CurrencyService(ICurrencyRepository repo)
    {
        _repo = repo;
    }

    public async Task<CurrencyDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<CurrencyDto>();
    }

    public async Task<PagedResult<CurrencyDto>> PageAsync(CurrencyQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword);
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
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
