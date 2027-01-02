using System.Collections.Frozen;
using LinkWin.Core.Localization;

namespace LinkWin.Service.Localization;

public sealed class LanguageResourceService(ILanguageStore store, ICurrentLanguage current, ILanguageCache cache) : ILanguageResourceService
{
    public static readonly LanguageOption Chinese = new(0, "zh", "中文", false, true);

    public async Task<IReadOnlyList<LanguageOption>> GetLanguagesAsync(CancellationToken ct = default)
    {
        var versions = await cache.VersionsAsync(ct);
        return await cache.GetAsync($"options:{versions?.Options}", () => store.OptionsAsync(ct), ct);
    }

    public static LanguageOption Default(IReadOnlyList<LanguageOption> options) =>
        options.FirstOrDefault(x => x.IsDefault) ?? options.FirstOrDefault(x => x.LangCode == "zh") ?? Chinese;

    public async Task<LanguageOption> GetDefaultLanguageAsync(CancellationToken ct = default) =>
        Default(await GetLanguagesAsync(ct));

    public async Task<LanguageOption> GetUserLanguageAsync(int? preference, CancellationToken ct = default)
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

    private async Task<Dictionary<int, MultiLangTextDto>> ResolveAsync(List<TranslationRow> rows, CancellationToken ct,
        bool useDefault = false)
    {
        var result = new Dictionary<int, MultiLangTextDto>();
        if (rows.Count == 0) return result;
        var fallback = await GetDefaultLanguageAsync(ct);
        foreach (var group in rows.GroupBy(x => x.Id))
        {
            var values = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase) { ["zh"] = group.First().DefaultVal };
            foreach (var entry in group)
                if (entry.LangCode != null && !string.IsNullOrWhiteSpace(entry.Translation))
                    values.TryAdd(entry.LangCode, entry.Translation);
            result.Add(group.Key, new(group.Key, Display(values, useDefault ? fallback.LangCode : current.LangCode, fallback.LangCode), values));
        }
        return result;
    }

    public async Task<IReadOnlyDictionary<int, MultiLangTextDto>> GetListAsync(IEnumerable<int> ids, CancellationToken ct = default)
    {
        var keys = ids.Where(id => id > 0).Distinct().ToArray();
        if (keys.Length == 0) return FrozenDictionary<int, MultiLangTextDto>.Empty;
        var versions = await cache.VersionsAsync(ct);
        var rows = await cache.ReadAsync(store, LangAreaType.Data, keys, null, versions, ct);
        return await ResolveAsync(rows, ct);
    }

    public async Task<MultiLangTextDto?> GetAsync(int id, CancellationToken ct = default) =>
        (await GetListAsync([id], ct)).GetValueOrDefault(id);

    public async Task<IReadOnlyDictionary<int, string>> ResolveDisplayNamesAsync(
        IEnumerable<(int Id, string? Chinese)> names, CancellationToken ct = default)
    {
        ct.ThrowIfCancellationRequested();
        if (!string.Equals(current.LangCode, "zh", StringComparison.OrdinalIgnoreCase))
            return await GetDisplayTextsAsync(names.Select(x => x.Id), ct);

        var result = new Dictionary<int, string>();
        var missing = new HashSet<int>();
        foreach (var (id, chinese) in names)
        {
            if (id <= 0 || missing.Contains(id)) continue;
            // 同一名称出现不同副本时回查原文，避免按行顺序选错名称。
            if (string.IsNullOrWhiteSpace(chinese) ||
                (result.TryGetValue(id, out var previous) && previous != chinese))
            {
                result.Remove(id);
                missing.Add(id);
            }
            else result[id] = chinese;
        }
        if (missing.Count > 0)
            foreach (var pair in await GetDisplayTextsAsync(missing, ct))
                result.Add(pair.Key, pair.Value);
        return result;
    }

    public async Task<string?> GetDisplayTextAsync(int id, CancellationToken ct = default) =>
        (await GetAsync(id, ct))?.DisplayName;

    public async Task<IReadOnlyDictionary<int, string>> GetDisplayTextsAsync(IEnumerable<int> ids, CancellationToken ct = default) =>
        (await GetListAsync(ids, ct)).ToDictionary(x => x.Key, x => x.Value.DisplayName);

    public Task<List<int>> SearchAsync(int areaId, string keyword, CancellationToken ct = default) =>
        string.IsNullOrWhiteSpace(keyword) ? Task.FromResult(new List<int>()) : store.SearchAsync(areaId, keyword.Trim(), ct);

    public Task<IReadOnlyDictionary<string, IReadOnlyDictionary<string, string>>> GetResourcesAsync(int appsId, CancellationToken ct = default) =>
        ResourcesAsync(appsId, LangAreaType.Frontend, ct);

    public async Task<string?> GetBackendTextAsync(int appsId, string areaCode, string textCode, CancellationToken ct = default)
    {
        var resources = await ResourcesAsync(appsId, LangAreaType.Backend, ct);
        return resources.GetValueOrDefault(areaCode)?.GetValueOrDefault(textCode);
    }

    private async Task<IReadOnlyDictionary<string, IReadOnlyDictionary<string, string>>> ResourcesAsync(
        int appsId, LangAreaType type, CancellationToken ct)
    {
        var versions = await cache.VersionsAsync(ct);
        var stamp = versions?.ModuleStamp(type, appsId);
        var key = $"resources:{type}:{appsId}:{current.Language}:{versions?.Options}:{stamp}";
        return await cache.GetAsync<IReadOnlyDictionary<string, IReadOnlyDictionary<string, string>>>(key, async () =>
        {
            var rows = await cache.ReadAsync(store, type, null, appsId, versions, ct);
            var texts = await ResolveAsync(rows, ct, useDefault: type == LangAreaType.Backend && current.Language == 0);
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
        }, ct);
    }

    public Task<T> InTransactionAsync<T>(Func<ILanguageWriteSession, Task<T>> work, CancellationToken ct = default) =>
        WriteAsync(work, ct, business: true);

    private async Task<T> WriteAsync<T>(Func<ILanguageWriteSession, Task<T>> work, CancellationToken ct, bool business = false)
    {
        var result = await store.WriteAsync(work, ct, business);
        cache.Invalidate();
        return result;
    }

    public Task<int> CreateAsync(TextChange input, CancellationToken ct = default) =>
        WriteAsync(tx => tx.CreateAsync(input), ct);

    public Task UpdateAsync(int id, TextChange input, CancellationToken ct = default) =>
        WriteAsync(async tx => { await tx.UpdateAsync(id, input); return id; }, ct);

    public Task DeleteAsync(int id, CancellationToken ct = default) =>
        WriteAsync(async tx => { await tx.DeleteAsync(id); return id; }, ct);
}
