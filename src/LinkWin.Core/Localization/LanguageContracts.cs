using System.Data.Common;

namespace LinkWin.Core.Localization;

public enum LangAreaType : byte
{
    Frontend = 1,
    Backend = 2,
    Data = 3
}

public record LanguageOption(int Language, string LangCode, string LangName, bool IsFromRtl, bool IsDefault);
public record LanguageSelection(LanguageOption Current, LanguageOption Default);
public record MultiLangTextDto(int Id, string DisplayName, IReadOnlyDictionary<string, string> Values);
public record TextChange(int AreaId, string TextCode, string TextName, string DefaultVal,
    IReadOnlyDictionary<int, string?> Translations, int SortIndex = 0, string? Remark = null);

public interface ICurrentLanguage
{
    LanguageOption Current { get; }
    int Language => Current.Language;
    string LangCode => Current.LangCode;
    string LangName => Current.LangName;
    bool IsFromRtl => Current.IsFromRtl;
}

public interface ILanguageResourceService
{
    Task<IReadOnlyList<LanguageOption>> GetLanguagesAsync(CancellationToken ct = default);
    Task<LanguageOption> GetDefaultLanguageAsync(CancellationToken ct = default);
    Task<LanguageOption> GetUserLanguageAsync(int? preference, CancellationToken ct = default);
    Task<MultiLangTextDto?> GetAsync(int id, CancellationToken ct = default);
    Task<IReadOnlyDictionary<int, MultiLangTextDto>> GetListAsync(IEnumerable<int> ids, CancellationToken ct = default);
    Task<IReadOnlyDictionary<int, string>> ResolveDisplayNamesAsync(
        IEnumerable<(int Id, string? Chinese)> names, CancellationToken ct = default);
    Task<string?> GetDisplayTextAsync(int id, CancellationToken ct = default);
    Task<IReadOnlyDictionary<int, string>> GetDisplayTextsAsync(IEnumerable<int> ids, CancellationToken ct = default);
    Task<List<int>> SearchAsync(int areaId, string keyword, CancellationToken ct = default);
    Task<IReadOnlyDictionary<string, IReadOnlyDictionary<string, string>>> GetResourcesAsync(int appsId, CancellationToken ct = default);
    Task<string?> GetBackendTextAsync(int appsId, string areaCode, string textCode, CancellationToken ct = default);
    Task<int> CreateAsync(TextChange input, CancellationToken ct = default);
    Task UpdateAsync(int id, TextChange input, CancellationToken ct = default);
    Task DeleteAsync(int id, CancellationToken ct = default);
    // 业务调用方可在同一连接和事务内保存名称和业务行。异常时整个事务回滚。
    Task<T> InTransactionAsync<T>(Func<ILanguageWriteSession, Task<T>> work, CancellationToken ct = default);
}

public interface ILanguageWriteSession
{
    DbTransaction Transaction { get; }
    Task<int> CreateAsync(TextChange input);
    Task UpdateAsync(int id, TextChange input);
    Task DeleteAsync(int id);
}

public record TranslationRow(int Id, int AppsId, string AreaCode, string TextCode, string DefaultVal,
    string? LangCode, string? Translation, int AreaId = 0);

public interface ILanguageStore
{
    Task<IReadOnlyList<LanguageOption>> OptionsAsync(CancellationToken ct);
    Task<List<TranslationRow>> ReadAsync(LangAreaType type, int[]? ids, int? appsId, CancellationToken ct);
    Task<List<int>> SearchAsync(int areaId, string keyword, CancellationToken ct);
    Task<T> WriteAsync<T>(Func<ILanguageWriteSession, Task<T>> work, CancellationToken ct, bool business = false);
}

public interface ILanguageCache
{
    Task<T> GetAsync<T>(string key, Func<Task<T>> load, CancellationToken ct = default) where T : class;
    Task<LanguageVersions?> VersionsAsync(CancellationToken ct) => Task.FromResult<LanguageVersions?>(null);
    Task<List<TranslationRow>> ReadAsync(ILanguageStore store, LangAreaType type, int[]? ids, int? app,
        LanguageVersions? versions, CancellationToken ct) => store.ReadAsync(type, ids, app, ct);
    void Invalidate();
}
