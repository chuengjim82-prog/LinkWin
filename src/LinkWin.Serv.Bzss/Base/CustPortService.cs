using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Service.Localization;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class CustPortService(ICustPortRepository repo, ILanguageResourceService texts) : ICustPortService
{
    private Task<List<CustPortDto>> ResolveAsync(List<CustPort> rows, CancellationToken ct)
        => DataNames.ResolveAsync(texts, rows.Adapt<List<CustPortDto>>(), ct, item => item.Code);

    public async Task<CustPortDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<CustPortDto>> PageAsync(CustPortQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.PortType, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(CustPortCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, CustPortUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, CustPortCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new CustPort();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            dto.Adapt(row);
            row.Code = dto.Code.Trim();
            row.PortType = dto.PortType.Trim();
            await repo.ValidateReferencesAsync(row, tx);
            var area = await repo.NameAreaAsync(tx, row);
            await name.SaveRowAsync(session, area, row, row.Code, row.SortIndex,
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
