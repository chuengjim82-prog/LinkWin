using LinkWin.Core.Localization;
using LinkWin.Service.Localization;
using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv4ItemAttnService(IServ4ItemAttnRepository repo, ILanguageResourceService texts) : IServ4ItemAttnService
{
    private async Task<List<Serv4ItemAttnDto>> ResolveAsync(List<Serv4ItemAttn> rows, CancellationToken ct)
    {
        var items = rows.Adapt<List<Serv4ItemAttnDto>>();
        if (items.Count == 0) return items;
        var definitions = (await repo.GetDefinitionsAsync(items.Select(x => x.ServAttnId).Distinct().ToArray(), ct))
            .ToDictionary(x => x.Id);
        foreach (var item in items)
        {
            if (!definitions.TryGetValue(item.ServAttnId, out var definition)) continue;
            item.AttnType = definition.AttnType;
            item.NameLtId = definition.NameLtId;
            item.FileType = definition.FileType;
            item.NeExtract = definition.NeExtract;
            item.OcrAction = definition.OcrAction;
        }
        await DataNames.ResolveAsync(texts, items, ct, x => x.AttnType);
        var ids = items.Select(x => x.ServStatusId).OfType<int>().Distinct().ToArray();
        if (ids.Length == 0) return items;
        var statuses = (await repo.GetStatusesAsync(ids, ct)).ToDictionary(x => x.Id);
        var names = await texts.GetListAsync(statuses.Values.Select(x => x.NameLtId), ct);
        foreach (var item in items)
        {
            if (item.ServStatusId is not int id || !statuses.TryGetValue(id, out var status)) continue;
            item.ServStatusCode = status.Statuss;
            if (!names.TryGetValue(status.NameLtId, out var name)) continue;
            item.ServStatusDisplayName = name.DisplayName;
            item.ServStatusNames = name.Values;
        }
        return items;
    }

    public async Task<Serv4ItemAttnDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await repo.GetAsync(id, ct);
        return e == null ? null : (await ResolveAsync([e], ct))[0];
    }

    public async Task<PagedResult<Serv4ItemAttnDto>> PageAsync(Serv4ItemAttnQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServKindId, q.ServItemId, q.ServTypeId, ct);
        return new PagedResult<Serv4ItemAttnDto>
        {
            Total = total,
            Items = await ResolveAsync(items, ct)
        };
    }

    public Task<int> CreateAsync(Serv4ItemAttnCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, Serv4ItemAttnUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, Serv4ItemAttnCreateDto dto)
    {
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new Serv4ItemAttn();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            dto.Adapt(row);
            await repo.PersistAsync(row, tx);
            return (before, row);
        });
        AuditChanges.Record(result.before, result.row);
        return result.row.Id;
    }

    public async Task DeleteAsync(int id)
    {
        var result = await texts.InTransactionAsync(async session =>
        {
            var row = await repo.LockAsync(id, session.Transaction);
            var before = AuditChanges.CaptureBefore(row);
            row.IsDeleted = true;
            await repo.PersistAsync(row, session.Transaction);
            return (before, row);
        });
        AuditChanges.Record(result.before, result.row);
    }
}
