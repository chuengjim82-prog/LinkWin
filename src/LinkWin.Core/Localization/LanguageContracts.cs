using System.Data.Common;

namespace LinkWin.Core.Localization;

public record LanguageOption(long Language, string LangCode, string LangName, bool IsFromRtl, bool IsDefault);
public record LanguageSelection(LanguageOption Current, LanguageOption Default);
public record MultiLangTextDto(long Id, string DisplayName, IReadOnlyDictionary<string, string> Values);
public record TextChange(long AreaId, string TextCode, string TextName, string DefaultVal,
    IReadOnlyDictionary<long, string?> Translations, int SortIndex = 0, string? Remark = null);

public interface ICurrentLanguage
{
    LanguageOption Current { get; }
    long Language => Current.Language;
    string LangCode => Current.LangCode;
    string LangName => Current.LangName;
    bool IsFromRtl => Current.IsFromRtl;
}

public interface ILangTextService
{
    Task<IReadOnlyList<LanguageOption>> GetLanguagesAsync(CancellationToken ct = default);
    Task<LanguageOption> GetDefaultLanguageAsync(CancellationToken ct = default);
    Task<LanguageOption> GetUserLanguageAsync(long? preference, CancellationToken ct = default);
    Task<MultiLangTextDto?> GetAsync(long id, CancellationToken ct = default);
    Task<IReadOnlyDictionary<long, MultiLangTextDto>> GetListAsync(IEnumerable<long> ids, CancellationToken ct = default);
    Task<string?> GetDisplayTextAsync(long id, CancellationToken ct = default);
    Task<IReadOnlyDictionary<long, string>> GetDisplayTextsAsync(IEnumerable<long> ids, CancellationToken ct = default);
    Task<List<long>> SearchAsync(long areaId, string keyword, CancellationToken ct = default);
    Task<IReadOnlyDictionary<string, IReadOnlyDictionary<string, string>>> GetResourcesAsync(long appsId, CancellationToken ct = default);
    Task<long> CreateAsync(TextChange input, CancellationToken ct = default);
    Task UpdateAsync(long id, TextChange input, CancellationToken ct = default);
    Task DeleteAsync(long id, CancellationToken ct = default);
    // 业务调用方可在同一连接和事务内保存名称和业务行。异常时整个事务回滚。
    Task<T> InTransactionAsync<T>(Func<ILanguageWriteSession, Task<T>> work, CancellationToken ct = default);
}

public interface ILanguageWriteSession
{
    DbTransaction Transaction { get; }
    Task<long> CreateAsync(TextChange input);
    Task UpdateAsync(long id, TextChange input);
    Task DeleteAsync(long id);
}

public record TranslationRow(long Id, long AppsId, string AreaCode, string TextCode, string DefaultVal,
    string? LangCode, string? Translation);

public interface ILanguageStore
{
    Task<IReadOnlyList<LanguageOption>> OptionsAsync(CancellationToken ct);
    Task<List<TranslationRow>> ReadAsync(long[]? ids, long? appsId, CancellationToken ct);
    Task<List<long>> SearchAsync(long areaId, string keyword, CancellationToken ct);
    Task<T> WriteAsync<T>(Func<ILanguageWriteSession, Task<T>> work, CancellationToken ct);
}

public interface ILanguageCache
{
    Task<T> GetAsync<T>(string key, Func<Task<T>> load) where T : class;
    void Invalidate();
}
