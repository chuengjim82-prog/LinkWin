using LinkWin.Service.Localization;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Core.Localization;
using LinkWin.Repository;
using Mapster;

namespace LinkWin.Serv.Base.Basc;

public partial class OptionKindService(IOptionKindRepository repo, ILanguageResourceService texts) : IOptionKindService
{
    private Task<List<OptionKindDto>> ResolveAsync(List<OptionKind> rows, CancellationToken ct)
        => DataNames.ResolveAsync(texts, rows.Adapt<List<OptionKindDto>>(), ct,
            item => item.KindCode);

    public async Task<OptionKindDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<OptionKindDto>> PageAsync(OptionKindQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.AppsId, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(OptionKindCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, OptionKindUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, OptionKindCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new OptionKind();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            row.AppsId = dto.AppsId;
            row.KindCode = dto.KindCode.Trim();
            row.SortIndex = dto.SortIndex;
            row.Remark = dto.Remark;
            await repo.ValidateAsync(tx, row);
            var area = await repo.NameAreaAsync(tx, row);
            await name.SaveRowAsync(session, area, row, row.KindCode, row.SortIndex,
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
