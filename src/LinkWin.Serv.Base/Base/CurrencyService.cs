using LinkWin.Core.Localization;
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
    private readonly ILangTextService _texts;

    public CurrencyService(ICurrencyRepository repo, ILangTextService texts)
    {
        _repo = repo;
        _texts = texts;
    }

    public async Task<CurrencyDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : (await ReferenceNames.ResolveAsync<CurrencyDto>(_texts, [e.Adapt<CurrencyDto>()], ct))[0];
    }

    public async Task<PagedResult<CurrencyDto>> PageAsync(CurrencyQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<CurrencyDto>
        {
            Total = total,
            Items = await ReferenceNames.ResolveAsync(_texts, items.Adapt<List<CurrencyDto>>(), ct)
        };
    }

    public Task<int> CreateAsync(CurrencyCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, CurrencyUpdateDto dto) => SaveAsync(id, dto);
    public Task DeleteAsync(int id) => ReferenceNames.DeleteAsync(_repo, _texts, id);

    private Task<int> SaveAsync(int? id, CurrencyCreateDto dto)
    {
        var names = dto.Names ?? new() { ["zh"] = dto.Name };
        return ReferenceNames.SaveAsync(_repo, _texts, id, names, (row, zh) =>
        {
            row.Code = dto.Code;
            row.Symbol = dto.Symbol;
            row.Name = ReferenceNames.LegacyValue(zh, 100);
            row.Remark = dto.Remark;
        }, row => row.Code);
    }
}
