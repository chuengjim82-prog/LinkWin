using LinkWin.Core.Localization;
using LinkWin.Repository;
using LinkWin.Repository.Localization;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Api.Shared.Services;

public sealed class LanguageContext : ICurrentLanguage
{
    public LanguageOption Current { get; set; } = new(0, "zh", "中文", false, true);
}

// Base 在 /me 返回版本，Bzss 复用会话校验响应，其他实例或旁路写入由短时过期兜底。
public sealed class LanguageCache(IMemoryCache cache) : ILanguageCache
{
    private string version = Guid.NewGuid().ToString("N");
    private string? upstream;
    public string Version => Volatile.Read(ref version);
    public void Invalidate() => Interlocked.Exchange(ref version, Guid.NewGuid().ToString("N"));

    public void Observe(string next)
    {
        if (Interlocked.Exchange(ref upstream, next) != next) Invalidate();
    }

    public async Task<T> GetAsync<T>(string key, Func<Task<T>> load) where T : class
    {
        var identity = (Version, key);
        if (cache.TryGetValue<T>(identity, out var value) && value != null) return value;
        var result = await load();
        cache.Set(identity, result, TimeSpan.FromSeconds(15));
        return result;
    }
}

public static class LanguageRegistration
{
    public static void AddLanguages<T>(this IServiceCollection services, IConfiguration config, string key)
        where T : class, ILangTextService
    {
        var connection = DatabaseServiceCollectionExtensions.ResolveConnection(config, key);
        services.AddMemoryCache();
        services.AddSingleton<LanguageCache>();
        services.AddSingleton<ILanguageCache>(p => p.GetRequiredService<LanguageCache>());
        services.AddScoped<LanguageContext>();
        services.AddScoped<ICurrentLanguage>(p => p.GetRequiredService<LanguageContext>());
        services.AddScoped<ILanguageStore>(p => new LanguageStore(() => new SqlConnection(connection), p.GetRequiredService<ICurrentUser>()));
        services.AddScoped<ILangTextService, T>();
    }
}
