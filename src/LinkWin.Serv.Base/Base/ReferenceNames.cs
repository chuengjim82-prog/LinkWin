using System.Text;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Base.Base;
using LinkWin.Ent.Base.Base;
using LinkWin.Repo.Base.Base;
using LinkWin.Repository;
using LinkWin.Service.Localization;

namespace LinkWin.Serv.Base.Base;

internal static class ReferenceNames
{
    // 兼容期旧列为 varchar，防止超长或不支持的字符被静默替换。
    internal static string LegacyValue(string? value, int limit)
    {
        var text = value?.Trim() ?? "";
        var encoding = CodePagesEncodingProvider.Instance.GetEncoding(936)!;
        if (encoding.GetByteCount(text) > limit || encoding.GetString(encoding.GetBytes(text)) != text)
            throw new BusinessException($"名称无法保存到兼容字段，请使用 GBK 可表示的字符且不超过 {limit} 字节");
        return text;
    }

    internal static async Task<List<T>> ResolveAsync<T>(ILangTextService texts, List<T> items, CancellationToken ct)
        where T : ReferenceNameDto
    {
        var names = await texts.GetListAsync(items.Select(x => x.NameLtId.GetValueOrDefault()), ct);
        foreach (var item in items)
        {
            if (!names.TryGetValue(item.NameLtId.GetValueOrDefault(), out var name))
            {
                var zh = item switch
                {
                    CountryDto c => c.CnName,
                    CityDto c => c.NameLc,
                    CurrencyDto c => c.Name,
                    _ => ""
                };
                item.DisplayName = zh;
                item.Names = new Dictionary<string, string> { ["zh"] = zh };
                continue;
            }
            item.DisplayName = name.DisplayName;
            item.Names = name.Values;
        }
        return items;
    }

    internal static async Task<int> SaveAsync<T>(IReferenceRepository<T> repo, ILangTextService texts, int? id,
        Dictionary<string, string?> values, Action<T, string> apply, Func<T, string> code)
        where T : ReferenceRow, new()
    {
        var name = await DataNameChange.PrepareAsync(texts, values);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new T();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            apply(row, name.Chinese);
            var area = await repo.AreaAsync(row, tx);
            if (!id.HasValue)
                row.NameLtId = await session.CreateAsync(new TextChange(area, $"Pending.{Guid.NewGuid():N}",
                    code(row), name.Chinese, new Dictionary<int, string?>(), 0));
            else
                row.NameLtId = await name.SaveAsync(session, area, row.Id, row.NameLtId, code(row), 0);
            await repo.PersistAsync(row, tx);
            if (!id.HasValue)
                await name.SaveAsync(session, area, row.Id, row.NameLtId, code(row), 0);
            return (row, before);
        });
        AuditChanges.Record(result.before, result.row);
        return result.row.Id;
    }

    internal static async Task DeleteAsync<T>(IReferenceRepository<T> repo, ILangTextService texts, int id) where T : ReferenceRow, new()
    {
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = await repo.LockAsync(id, tx);
            var before = AuditChanges.CaptureBefore(row);
            await repo.AreaAsync(row, tx);
            if (row.NameLtId is int nameId) await session.DeleteAsync(nameId);
            row.IsDeleted = true;
            await repo.PersistAsync(row, tx);
            return (before, row);
        });
        AuditChanges.Record(result.before, result.row);
    }
}
