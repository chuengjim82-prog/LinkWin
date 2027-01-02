using System.Runtime.CompilerServices;
using System.Text.RegularExpressions;
using LinkWin.Api.Base.Infrastructure;
using LinkWin.Repo.Base.Auth;
using LinkWin.Repository;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.IntegrationTests;

public class LayerConventionTests
{
    private static string SourceRoot([CallerFilePath] string file = "") =>
        Path.GetFullPath(Path.Combine(Path.GetDirectoryName(file)!, "../../src"));

    [Fact]
    public void BusinessFilesFollowTheirPublicType()
    {
        var declaration = new Regex(@"^public\s+(?:(?:sealed|abstract|static|readonly|partial)\s+)*(?:record(?:\s+(?:class|struct))?|class|interface|struct|enum)\s+(\w+)", RegexOptions.Multiline);
        foreach (var area in new[] { "Base", "Bzss" })
        foreach (var layer in new[] { "Ent", "Dtos", "Repo", "Serv" })
        {
            var root = Path.Combine(SourceRoot(), $"LinkWin.{layer}.{area}");
            foreach (var path in Directory.EnumerateFiles(root, "*.cs", SearchOption.AllDirectories))
            {
                var parts = Path.GetRelativePath(root, path).Split(Path.DirectorySeparatorChar);
                if (parts[0] is "obj" or "bin" or "Migrations") continue;
                var types = declaration.Matches(File.ReadAllText(path));
                if (types.Count == 0) continue;
                Assert.True(types.Count == 1 && types[0].Groups[1].Value == parts[^1].Split('.')[0], path);
                if (layer == "Repo" && parts[^1].Contains("Repository"))
                    Assert.True(parts.Length == 3, path);
            }
        }
    }

    [Theory]
    [InlineData("Base")]
    [InlineData("Bzss")]
    [InlineData("File")]
    [InlineData("Logs")]
    public void DtosUseBusinessFoldersWithoutExtendingNamespaces(string area)
    {
        var project = $"LinkWin.Dtos.{area}";
        var root = Path.Combine(SourceRoot(), project);
        var entityDto = new Regex(@"^(.+?)(?:BatchCreate|Create|Update|Query|Write|Search|View)Dto$");
        foreach (var path in Directory.EnumerateFiles(root, "*.cs", SearchOption.AllDirectories))
        {
            var parts = Path.GetRelativePath(root, path).Split(Path.DirectorySeparatorChar);
            if (parts[0] is "obj" or "bin") continue;
            var hasModule = (area is "Base" or "Bzss") && parts[0] != "Common";
            Assert.True(parts.Length == (hasModule ? 3 : 2), path);
            var expected = hasModule ? $"{project}.{parts[0]}" : project;
            Assert.Contains($"namespace {expected};", File.ReadAllText(path));

            var match = entityDto.Match(Path.GetFileNameWithoutExtension(path));
            if (match.Success)
                Assert.True(parts[^2] == match.Groups[1].Value, path);
        }
    }

    [Fact]
    public void AuthenticationInfrastructureDelegatesSqlToRepositories()
    {
        var root = Path.Combine(SourceRoot(), "LinkWin.Api.Base", "Infrastructure");
        foreach (var path in Directory.EnumerateFiles(root, "*.cs"))
            Assert.DoesNotMatch(@"SqlConnection|\.CreateCommand\(|\.Ado\.", File.ReadAllText(path));

        using var provider = new ServiceCollection()
            .AddSingleton<IConfiguration>(new ConfigurationBuilder().Build())
            .AddLinkWinRepositories(typeof(PermissionRepository).Assembly)
            .AddScoped<SsoSessions>()
            .BuildServiceProvider(validateScopes: true);
        using var scope = provider.CreateScope();
        Assert.IsType<PermissionRepository>(scope.ServiceProvider.GetRequiredService<IPermissionRepository>());
        Assert.NotNull(scope.ServiceProvider.GetRequiredService<SsoSessions>());
    }

    [Fact]
    public async Task RepositoryRowsPreserveExplicitGrantsAndDenials()
    {
        var permissions = await FunctionPermissions.Load(new Rows(), 1, 2, default);
        Assert.True(permissions.ExplicitlyAllows("HEAD", "api/basc/city/{key}"));
        Assert.False(permissions.ExplicitlyAllows("PUT", "api/basc/city/{id}"));
        Assert.False(permissions.ExplicitlyAllows("GET", "api/other"));
        Assert.True(permissions.Granted(4));
        Assert.True(permissions.ExplicitlyAllows("GET", "api/msg/manage"));
        Assert.True(permissions.ExplicitlyAllows("GET", "api/msg/manage/{id:int}/receivers"));
        Assert.False(permissions.ExplicitlyAllows("POST", "api/msg/message/send"));
        Assert.False(permissions.ExplicitlyAllows("GET", "api/msg/manage/targets"));
    }

    private sealed class Rows : IPermissionRepository
    {
        public Task<List<FunctionRow>> ReadFunctionsAsync(int app, int uid, CancellationToken ct) =>
            Task.FromResult<List<FunctionRow>>([
                new(1, 0, true, "get", "/api/basc/city/{id:int}", " query "),
                new(2, 1, true, "put", "/api/basc/city/{id:int}", "edit"),
                new(3, 1, false, "PUT", "/api/basc/city/{id}", "edit"),
                new(4, 0, true, null, null, null),
                new(5, 0, true, "GET", "/api/msg/manage", "query"),
                new(5, 0, true, "GET", "/api/msg/manage/{id}/receivers", "query"),
                new(6, 5, false, "POST", "/api/msg/message/send", "send"),
                new(6, 5, false, "GET", "/api/msg/manage/targets", "send")
            ]);
        public Task<PermissionCatalog> ReadCatalogAsync(CancellationToken ct) => throw new NotSupportedException();
        public Task<PermissionReport> ReadReportAsync(int uid, int app, CancellationToken ct) => throw new NotSupportedException();
        public Task<int[]?> ReadCompanyIdsAsync(int app, int uid, CancellationToken ct) => throw new NotSupportedException();
        public Task<List<string>> ReadLabelsAsync(int[] ids, bool companies, CancellationToken ct) => throw new NotSupportedException();
    }
}
