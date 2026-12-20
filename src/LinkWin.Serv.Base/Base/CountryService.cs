using LinkWin.Core.Localization;
using LinkWin.Repository;
using LinkWin.Ent.Base.Base;
using LinkWin.Repo.Base.Base;
using LinkWin.Dtos.Base.Base;
using Mapster;

namespace LinkWin.Serv.Base.Base;

public partial class CountryService : ICountryService
{
    private readonly ICountryRepository _repo;
    private readonly ILangTextService _texts;

    public CountryService(ICountryRepository repo, ILangTextService texts)
    {
        _repo = repo;
        _texts = texts;
    }

    public async Task<CountryDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : (await ReferenceNames.ResolveAsync<CountryDto>(_texts, [e.Adapt<CountryDto>()], ct))[0];
    }

    public async Task<PagedResult<CountryDto>> PageAsync(CountryQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<CountryDto>
        {
            Total = total,
            Items = await ReferenceNames.ResolveAsync(_texts, items.Adapt<List<CountryDto>>(), ct)
        };
    }

    public Task<int> CreateAsync(CountryCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, CountryUpdateDto dto) => SaveAsync(id, dto);
    public Task DeleteAsync(int id) => ReferenceNames.DeleteAsync(_repo, _texts, id);

    private Task<int> SaveAsync(int? id, CountryCreateDto dto)
    {
        var names = dto.Names ?? new() { ["zh"] = dto.CnName, ["en"] = dto.EnName };
        return ReferenceNames.SaveAsync(_repo, _texts, id, names, (row, zh) =>
        {
            row.Code2 = dto.Code2;
            row.Code3 = dto.Code3;
            row.Currency = dto.Currency;
            row.TimeZone = dto.TimeZone;
            row.CnName = ReferenceNames.LegacyValue(zh, 100);
            if (names.TryGetValue("en", out var en)) row.EnName = ReferenceNames.LegacyValue(en, 200);
            row.Remark = dto.Remark;
        }, row => row.Code2);
    }
}
