#if DEBUG
namespace LinkWin.Api.Docs.Infrastructure;

internal static class LocalAuthentication
{
    // 开发环境与本地签发服务使用同一套 JWT 参数，避免 Docs 默认配置中的发布密钥生效。
    internal static void UseBaseJwt(ConfigurationManager config)
    {
        string[] keys = ["Jwt:Issuer", "Jwt:Audience", "Jwt:SecretKey"];

        var docs = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", ".."));
        if (!File.Exists(Path.Combine(docs, "LinkWin.Api.Docs.csproj"))) return;
        var auth = Path.GetFullPath(Path.Combine(docs, "..", "LinkWin.Api.Base"));
        if (!File.Exists(Path.Combine(auth, "LinkWin.Api.Base.csproj"))) return;

        using var source = new ConfigurationManager();
        source.SetBasePath(auth)
            .AddJsonFile("appsettings.json")
            .AddJsonFile("appsettings.Development.json");
        if (keys.Any(key => string.IsNullOrWhiteSpace(source[key])))
            throw new InvalidOperationException("本地 Base 的 JWT 配置不完整");
        config.AddInMemoryCollection(keys.ToDictionary(key => key, key => source[key]));
    }
}
#endif
