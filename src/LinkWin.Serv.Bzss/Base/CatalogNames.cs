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
    internal static Task<List<T>> ResolveAsync<T>(ILanguageResourceService texts, List<T> items, CancellationToken ct)
        where T : CatalogNameDto
        => DataNames.ResolveAsync(texts, items, ct);

    internal static async Task<int> SaveAsync<T>(ICatalogRepository<T> repo, ILanguageResourceService texts, int? id,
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
            row.NameLtCn = name.Chinese;
            var area = await repo.AreaAsync(row, tx);
            if (!id.HasValue)
                row.NameLtId = await name.ReserveAsync(session, area, row.Code, sortIndex);
            await repo.PersistAsync(row, tx);
            await name.SaveAsync(session, area, row.Id, row.NameLtId, row.Code, sortIndex);
            var auditParts = saveParts == null ? null : await saveParts(row, tx);
            return (row, before, auditParts);
        });
        AuditChanges.Record(result.before, result.row);
        result.auditParts?.Invoke();
        return result.row.Id;
    }

    internal static async Task DeleteAsync<T>(ICatalogRepository<T> repo, ILanguageResourceService texts, int id,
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
