using LinkWin.Core.Localization;
using LinkWin.Repository;
using LinkWin.Ent.Base.Base;
using LinkWin.Repo.Base.Base;
using LinkWin.Dtos.Base.Base;
using Mapster;

namespace LinkWin.Serv.Base.Base;

public partial class CityService : ICityService
{
    private readonly ICityRepository _repo;
    private readonly ILangTextService _texts;

    public CityService(ICityRepository repo, ILangTextService texts)
    {
        _repo = repo;
        _texts = texts;
    }

    public async Task<CityDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : (await ReferenceNames.ResolveAsync<CityDto>(_texts, [e.Adapt<CityDto>()], ct))[0];
    }

    public async Task<PagedResult<CityDto>> PageAsync(CityQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.CountryId, ct);
        return new PagedResult<CityDto>
        {
            Total = total,
            Items = await ReferenceNames.ResolveAsync(_texts, items.Adapt<List<CityDto>>(), ct)
        };
    }

    public Task<int> CreateAsync(CityCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, CityUpdateDto dto) => SaveAsync(id, dto);
    public Task DeleteAsync(int id) => ReferenceNames.DeleteAsync(_repo, _texts, id);

    private Task<int> SaveAsync(int? id, CityCreateDto dto)
    {
        var names = dto.Names ?? new() { ["zh"] = dto.NameLc, ["en"] = dto.NameEn };
        return ReferenceNames.SaveAsync(_repo, _texts, id, names, (row, zh) =>
        {
            row.CountryId = dto.CountryId;
            // 地址按本地名保存，修改译文时保留已有本地名。
            if (!string.IsNullOrWhiteSpace(dto.NameLc)) row.NameLc = dto.NameLc.Trim();
            else if (row.Id == 0) row.NameLc = zh;
            if (row.NameLc.Length > 100) throw new BusinessException("城市本地名不能超过 100 个字符");
            if (names.TryGetValue("en", out var en)) row.NameEn = ReferenceNames.LegacyValue(en, 100);
            row.Remark = dto.Remark;
        }, row => $"City.{row.Id}");
    }
}
