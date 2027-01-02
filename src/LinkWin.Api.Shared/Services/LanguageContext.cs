using LinkWin.Core.Localization;
using LinkWin.Repository;
using LinkWin.Repository.Localization;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Api.Shared.Services;

public sealed class LanguageContext : ICurrentLanguage
{
    public LanguageOption Current { get; set; } = new(0, "zh", "中文", false, true);
}

public static class LanguageRegistration
{
    public static void AddLanguages<T>(this IServiceCollection services, IConfiguration config, string key)
        where T : class, ILanguageResourceService
    {
        var connection = DatabaseServiceCollectionExtensions.ResolveConnection(config, key);
        services.AddMemoryCache();
        var baseConnection = new SqlConnectionStringBuilder(connection) { InitialCatalog = "LinkWinBase" }.ConnectionString;
        services.AddSingleton<ILanguageVersionSource>(new LanguageVersionSource(() => new SqlConnection(baseConnection)));
        services.AddSingleton<LanguageCache>();
        services.AddSingleton<ILanguageCache>(p => p.GetRequiredService<LanguageCache>());
        services.AddScoped<LanguageContext>();
        services.AddScoped<ICurrentLanguage>(p => p.GetRequiredService<LanguageContext>());
        services.AddScoped<ILanguageStore>(p => new LanguageStore(() => new SqlConnection(baseConnection),
            p.GetRequiredService<ICurrentUser>(), () => new SqlConnection(connection)));
        services.AddScoped<ILanguageResourceService, T>();
    }
}
