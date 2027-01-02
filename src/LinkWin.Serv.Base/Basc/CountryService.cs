using LinkWin.Service.Localization;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Core.Localization;
using LinkWin.Repository;
using Mapster;

namespace LinkWin.Serv.Base.Basc;

public partial class CountryService(ICountryRepository repo, ILanguageResourceService texts) : ICountryService
{
    private Task<List<CountryDto>> ResolveAsync(List<Country> rows, CancellationToken ct)
        => DataNames.ResolveAsync(texts, rows.Adapt<List<CountryDto>>(), ct,
            item => item.Code2);

    public async Task<CountryDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<CountryDto>> PageAsync(CountryQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(CountryCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, CountryUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, CountryCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new Country();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            row.Code2 = dto.Code2.Trim();
            row.Code3 = dto.Code3.Trim();
            row.SortIndex = dto.SortIndex;
            row.Remark = dto.Remark;
            var area = await repo.NameAreaAsync(tx, row);
            await name.SaveRowAsync(session, area, row, row.Code2, row.SortIndex,
                () => repo.InsertAsync(row, tx));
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
