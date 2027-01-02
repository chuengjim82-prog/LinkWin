using LinkWin.Service.Localization;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Core.Localization;
using LinkWin.Repository;
using Mapster;

namespace LinkWin.Serv.Base.Basc;

public partial class CityService(ICityRepository repo, ICountryRepository countries, ILanguageResourceService texts) : ICityService
{
    private Task<List<CityDto>> ResolveAsync(List<City> rows, CancellationToken ct)
        => DataNames.ResolveAsync(texts, rows.Adapt<List<CityDto>>(), ct);

    public async Task<CityDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<CityDto>> PageAsync(CityQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.CountryId, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(CityCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, CityUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, CityCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            await countries.LockAsync(dto.CountryId, tx);
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new City();
            if (id.HasValue && row.CountryId != dto.CountryId) await repo.CheckDeliveryRoutesAsync(row.Id, tx);
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            row.CountryId = dto.CountryId;
            row.NameLtCn = name.Chinese;
            row.Remark = dto.Remark;
            var area = await repo.NameAreaAsync(tx, row);
            // 城市没有业务编码，沿用 City.{Id} 作为语言维护中的文本名称。
            if (!id.HasValue)
            {
                row.NameLtId = await name.ReserveAsync(session, area, "City");
                await repo.InsertAsync(row, tx);
            }
            await name.SaveAsync(session, area, row.Id, row.NameLtId, $"City.{row.Id}", 0);
            if (id.HasValue) await repo.SaveAsync(row, tx);
            return (before, row);
        });
        AuditChanges.Record(result.before, result.row);
        return result.row.Id;
    }

    public async Task DeleteAsync(int id)
    {
        var audit = await texts.InTransactionAsync(session => repo.DeleteNamedAsync(id, session));
        audit();
    }
}
