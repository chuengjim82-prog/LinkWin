using System.Collections.Frozen;
using LinkWin.Core.Localization;

namespace LinkWin.Service.Localization;

public sealed class LangTextService(ILanguageStore store, ICurrentLanguage current, ILanguageCache cache) : ILangTextService
{
    public static readonly LanguageOption Chinese = new(0, "zh", "中文", false, true);

    public Task<IReadOnlyList<LanguageOption>> GetLanguagesAsync(CancellationToken ct = default) =>
        cache.GetAsync("options", () => store.OptionsAsync(ct));

    public static LanguageOption Default(IReadOnlyList<LanguageOption> options) =>
        options.FirstOrDefault(x => x.IsDefault) ?? options.FirstOrDefault(x => x.LangCode == "zh") ?? Chinese;

    public async Task<LanguageOption> GetDefaultLanguageAsync(CancellationToken ct = default) =>
        Default(await GetLanguagesAsync(ct));

    public async Task<LanguageOption> GetUserLanguageAsync(long? preference, CancellationToken ct = default)
    {
        var options = await GetLanguagesAsync(ct);
        return options.FirstOrDefault(x => x.Language == preference) ?? Default(options);
    }

    public static string Display(IReadOnlyDictionary<string, string> values, string language, string fallback)
    {
        if (values.TryGetValue(language, out var selected) && !string.IsNullOrWhiteSpace(selected)) return selected;
        if (values.TryGetValue(fallback, out var alternative) && !string.IsNullOrWhiteSpace(alternative)) return alternative;
        return values["zh"];
    }

    private async Task<Dictionary<long, MultiLangTextDto>> ResolveAsync(List<TranslationRow> rows, CancellationToken ct)
    {
        var result = new Dictionary<long, MultiLangTextDto>();
        if (rows.Count == 0) return result;
        var fallback = await GetDefaultLanguageAsync(ct);
        foreach (var group in rows.GroupBy(x => x.Id))
        {
            var values = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase) { ["zh"] = group.First().DefaultVal };
            foreach (var entry in group)
                if (entry.LangCode != null && !string.IsNullOrWhiteSpace(entry.Translation))
                    values.TryAdd(entry.LangCode, entry.Translation);
            result.Add(group.Key, new(group.Key, Display(values, current.LangCode, fallback.LangCode), values));
        }
        return result;
    }

    public async Task<IReadOnlyDictionary<long, MultiLangTextDto>> GetListAsync(IEnumerable<long> ids, CancellationToken ct = default)
    {
        var keys = ids.Where(id => id > 0).Distinct().ToArray();
        if (keys.Length == 0) return FrozenDictionary<long, MultiLangTextDto>.Empty;
        return await ResolveAsync(await store.ReadAsync(keys, null, ct), ct);
    }

    public async Task<MultiLangTextDto?> GetAsync(long id, CancellationToken ct = default) =>
        (await GetListAsync([id], ct)).GetValueOrDefault(id);

    public async Task<string?> GetDisplayTextAsync(long id, CancellationToken ct = default) =>
        (await GetAsync(id, ct))?.DisplayName;

    public async Task<IReadOnlyDictionary<long, string>> GetDisplayTextsAsync(IEnumerable<long> ids, CancellationToken ct = default) =>
        (await GetListAsync(ids, ct)).ToDictionary(x => x.Key, x => x.Value.DisplayName);

    public Task<List<long>> SearchAsync(long areaId, string keyword, CancellationToken ct = default) =>
        string.IsNullOrWhiteSpace(keyword) ? Task.FromResult(new List<long>()) : store.SearchAsync(areaId, keyword.Trim(), ct);

    public Task<IReadOnlyDictionary<string, IReadOnlyDictionary<string, string>>> GetResourcesAsync(long appsId, CancellationToken ct = default) =>
        cache.GetAsync<IReadOnlyDictionary<string, IReadOnlyDictionary<string, string>>>($"resources:{appsId}:{current.Language}", async () =>
        {
            var rows = await store.ReadAsync(null, appsId, ct);
            var texts = await ResolveAsync(rows, ct);
            var modules = new Dictionary<string, Dictionary<string, string>>(StringComparer.OrdinalIgnoreCase);
            // 应用专用文本覆盖同模块、同编码的公共文本。
            foreach (var row in rows.DistinctBy(r => r.Id).OrderBy(x => x.AppsId))
            {
                if (!modules.TryGetValue(row.AreaCode, out var module))
                    modules[row.AreaCode] = module = new(StringComparer.OrdinalIgnoreCase);
                module[row.TextCode] = texts[row.Id].DisplayName;
            }
            return modules.ToFrozenDictionary(x => x.Key,
                x => (IReadOnlyDictionary<string, string>)x.Value.ToFrozenDictionary(StringComparer.OrdinalIgnoreCase),
                StringComparer.OrdinalIgnoreCase);
        });

    public async Task<T> InTransactionAsync<T>(Func<ILanguageWriteSession, Task<T>> work, CancellationToken ct = default)
    {
        var result = await store.WriteAsync(work, ct);
        cache.Invalidate();
        return result;
    }

    public Task<long> CreateAsync(TextChange input, CancellationToken ct = default) =>
        InTransactionAsync(tx => tx.CreateAsync(input), ct);

    public Task UpdateAsync(long id, TextChange input, CancellationToken ct = default) =>
        InTransactionAsync(async tx => { await tx.UpdateAsync(id, input); return id; }, ct);

    public Task DeleteAsync(long id, CancellationToken ct = default) =>
        InTransactionAsync(async tx => { await tx.DeleteAsync(id); return id; }, ct);
}
