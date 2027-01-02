using System.Collections.Frozen;
using System.Security.Cryptography;
using System.Text;

namespace LinkWin.Core.Localization;

// 前后台以 AreaId 为单位，业务名称以 LangItemId 为单位。版本来自数据库，实例间可直接比较。
public sealed record LanguageScope(LangAreaType Type, int Id, int AppsId, string AreaCode, string Stamp);

public sealed class LanguageVersions
{
    public string Revision { get; }
    public string Options { get; }
    public IReadOnlyDictionary<int, LanguageScope> Data { get; }
    private sealed record ModuleSet(LanguageScope[] Items, string Stamp);
    private readonly FrozenDictionary<(LangAreaType, int), ModuleSet> modules;
    private readonly string navigation;

    public LanguageVersions(string revision, string options, IEnumerable<LanguageScope> scopes)
    {
        Revision = revision;
        Options = options;
        var ordered = scopes.OrderBy(s => s.Id).ToArray();
        Data = ordered.Where(s => s.Type == LangAreaType.Data).ToFrozenDictionary(s => s.Id);
        var areas = ordered.Where(s => s.Type != LangAreaType.Data).ToArray();
        var sets = new Dictionary<(LangAreaType, int), ModuleSet>();
        foreach (var type in new[] { LangAreaType.Frontend, LangAreaType.Backend })
        foreach (var app in areas.Where(s => s.Type == type).Select(s => s.AppsId).Append(0).Distinct())
        {
            var items = areas.Where(s => s.Type == type && (s.AppsId == 0 || s.AppsId == app)).ToArray();
            sets[(type, app)] = new(items, Signature(items));
        }
        modules = sets.ToFrozenDictionary();
        navigation = Signature(ordered.Where(s => s.Type == LangAreaType.Data &&
            (s.AreaCode.Equals("Auth.AppsMenu", StringComparison.OrdinalIgnoreCase) ||
             s.AreaCode.Equals("Auth.AppsInfo", StringComparison.OrdinalIgnoreCase))));
    }

    private ModuleSet Set(LangAreaType type, int app) =>
        modules.TryGetValue((type, app), out var set) ? set : modules[(type, 0)];

    public IReadOnlyList<LanguageScope> Modules(LangAreaType type, int app) => Set(type, app).Items;
    public string ModuleStamp(LangAreaType type, int app) => Set(type, app).Stamp;
    public string Frontend(int app) => $"{Options}:{navigation}:{ModuleStamp(LangAreaType.Frontend, app)}";

    private static string Signature(IEnumerable<LanguageScope> scopes)
    {
        var value = string.Join(";", scopes.Select(s => $"{s.Id}:{s.Stamp}"));
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
    }
}

public interface ILanguageVersionSource
{
    Task<LanguageVersions> ReadAsync(LanguageVersions? previous, CancellationToken ct);
}
