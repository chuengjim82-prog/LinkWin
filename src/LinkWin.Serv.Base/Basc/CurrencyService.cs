using LinkWin.Service.Localization;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Core.Localization;
using LinkWin.Repository;
using Mapster;

namespace LinkWin.Serv.Base.Basc;

public partial class CurrencyService(ICurrencyRepository repo, ILanguageResourceService texts) : ICurrencyService
{
    private Task<List<CurrencyDto>> ResolveAsync(List<Currency> rows, CancellationToken ct)
        => DataNames.ResolveAsync(texts, rows.Adapt<List<CurrencyDto>>(), ct,
            item => item.Code);

    public async Task<CurrencyDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<CurrencyDto>> PageAsync(CurrencyQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(CurrencyCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, CurrencyUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, CurrencyCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new Currency();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            row.Code = dto.Code.Trim();
            row.Symbol = dto.Symbol.Trim();
            row.Remark = dto.Remark;
            var area = await repo.NameAreaAsync(tx, row);
            await name.SaveRowAsync(session, area, row, row.Code, 0,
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
