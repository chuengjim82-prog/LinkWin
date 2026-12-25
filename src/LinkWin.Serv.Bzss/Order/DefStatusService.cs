using LinkWin.Service.Localization;
using LinkWin.Ent.Bzss.Order;
using LinkWin.Repo.Bzss.Order;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Order;
using LinkWin.Core.Localization;
using LinkWin.Repository;
using Mapster;

namespace LinkWin.Serv.Bzss.Order;

public class DefStatusService(IDefStatusRepository repo, ILangTextService texts) : IDefStatusService
{
    private Task<List<DefStatusDto>> ResolveAsync(List<DefStatus> rows, CancellationToken ct)
        => DataNames.ResolveAsync(texts, rows.Adapt<List<DefStatusDto>>(), ct,
            item => $"订单状态 #{item.Id}");

    public async Task<DefStatusDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<DefStatusDto>> PageAsync(DefStatusQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.StatusLevel, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(DefStatusCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, DefStatusUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, DefStatusCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new DefStatus();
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
