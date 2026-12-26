using LinkWin.Service.Localization;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Core.Localization;
using LinkWin.Repository;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public class Serv5StatusService(IServ5StatusRepository repo, ILangTextService texts) : IServ5StatusService
{
    private Task<List<Serv5StatusDto>> ResolveAsync(List<Serv5Status> rows, CancellationToken ct)
        => DataNames.ResolveAsync(texts, rows.Adapt<List<Serv5StatusDto>>(), ct,
            item => $"订单状态 #{item.Id}");

    public async Task<Serv5StatusDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<Serv5StatusDto>> PageAsync(Serv5StatusQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.StatusLevel, q.ServKindId, q.ServItemId, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(Serv5StatusCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, Serv5StatusUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, Serv5StatusCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new Serv5Status();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            var code = dto.Statuss.Trim();
            if (id.HasValue && (row.ServKindId != dto.ServKindId || row.ServTypeId != dto.ServTypeId
                || row.StatusLevel != dto.StatusLevel || row.ObjectType != dto.ObjectType
                || row.Statusi != dto.Statusi || row.Statuss != code))
                await repo.EnsureEmptyAsync(row, tx);
            dto.Adapt(row);
            row.Statuss = code;
            row.DisColor = dto.DisColor?.Trim() ?? "default";
            await repo.ValidateAsync(row, tx);
            var area = await repo.NameAreaAsync(tx, row);
            var change = new TextChange(area, $"{row.ServKindId}.{row.ServTypeId}.{row.StatusLevel}.{code}", code, name.Chinese, name.Translations, row.SortIndex);
            if (row.NameLtId == 0) row.NameLtId = await session.CreateAsync(change);
            else await session.UpdateAsync(row.NameLtId, change);
            if (id.HasValue) await repo.SaveAsync(row, tx);
            else await repo.InsertAsync(row, tx);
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
