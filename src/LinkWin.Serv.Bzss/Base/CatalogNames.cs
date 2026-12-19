using System.Data.Common;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Service.Localization;

namespace LinkWin.Serv.Bzss.Base;

internal static class CatalogNames
{
    internal static async Task<List<T>> ResolveAsync<T>(ILangTextService texts, List<T> items, CancellationToken ct)
        where T : CatalogNameDto
    {
        var names = await texts.GetListAsync(items.Select(x => x.NameLtId), ct);
        foreach (var item in items)
        {
            if (!names.TryGetValue(item.NameLtId, out var name)) continue;
            item.DisplayName = name.DisplayName;
            item.Names = name.Values;
        }
        return items;
    }

    internal static async Task<int> SaveAsync<T>(ICatalogRepository<T> repo, ILangTextService texts, int? id,
        Dictionary<string, string?> values, int sortIndex, Func<T, DbTransaction, Task> apply,
        Func<T, DbTransaction, Task<Action>>? saveParts = null) where T : CatalogRow, new()
    {
        var name = await DataNameChange.PrepareAsync(texts, values);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new T();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            await apply(row, tx);
            var area = await repo.AreaAsync(row, tx);
            if (!id.HasValue)
                row.NameLtId = await session.CreateAsync(new TextChange(area, $"Pending.{Guid.NewGuid():N}",
                    row.Code, name.Chinese, new Dictionary<int, string?>(), sortIndex));
            await repo.PersistAsync(row, tx);
            await name.SaveAsync(session, area, row.Id, row.NameLtId, row.Code, sortIndex);
            var auditParts = saveParts == null ? null : await saveParts(row, tx);
            return (row, before, auditParts);
        });
        AuditChanges.Record(result.before, result.row);
        result.auditParts?.Invoke();
        return result.row.Id;
    }

    internal static async Task DeleteAsync<T>(ICatalogRepository<T> repo, ILangTextService texts, int id,
        Func<DbTransaction, Task> validate) where T : CatalogRow, new()
    {
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = await repo.LockAsync(id, tx);
            await validate(tx);
            var before = AuditChanges.CaptureBefore(row);
            await repo.AreaAsync(row, tx);
            await session.DeleteAsync(row.NameLtId);
            row.IsDeleted = true;
            await repo.PersistAsync(row, tx);
            return (before, row);
        });
        AuditChanges.Record(result.before, result.row);
    }
}
