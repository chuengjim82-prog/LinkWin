using LinkWin.Api.Shared.Logging;
using LinkWin.Ent.Logs;
using LinkWin.Repo.Logs;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class AuditQueueTests(TestDatabase db) : IDisposable
{
    private readonly DirectoryInfo root = Directory.CreateTempSubdirectory("LinkWinAudit-");
    private readonly EphemeralDataProtectionProvider keys = new();
    private string Folder => Path.Combine(root.FullName, "test");

    private sealed class TestHost : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = "Test";
        public string ApplicationName { get; set; } = "test";
        public string ContentRootPath { get; set; } = "";
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    private AuditQueue Create(int capacity)
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Logs:PendingPath"] = root.FullName,
            ["Logs:QueueCapacity"] = capacity.ToString(),
            ["Logs:FlushIntervalSeconds"] = "1",
            ["Logs:MaxRetryCount"] = "0"
        }).Build();
        return new AuditQueue(new LogRepository(db.Orm), config, new TestHost(), keys, NullLogger<AuditQueue>.Instance);
    }

    private static LoginLog Login(string type) => new() { LoginTime = DateTime.UtcNow, LoginType = type };

    [SqlFact]
    public async Task IsolatesRejectedRowAndDrainsRestOnShutdown()
    {
        using var queue = Create(10);
        var good = Login("valid");
        var bad = Login("invalid");
        await queue.WriteAsync(good);
        await queue.WriteAsync(bad);
        await queue.WriteAsync(Login("also-valid"));
        await queue.StartAsync(default);
        await queue.StopAsync(default);
        Assert.Equal(1, queue.IsolatedCount);
        Assert.True(File.Exists(Path.Combine(Folder, $"{bad.EventId:N}.pending.rejected")));
        Assert.Empty(Directory.GetFiles(Folder, "*.pending"));
        Assert.True(await db.Orm.Select<LoginLog>().Where(x => x.EventId == good.EventId).AnyAsync());
        Assert.False(await db.Orm.Select<LoginLog>().Where(x => x.EventId == bad.EventId).AnyAsync());
    }

    [SqlFact]
    public async Task FullQueueReplaysEncryptedAuditAfterRestart()
    {
        using var first = Create(1);
        var pending = Login("private-event");
        await first.WriteAsync(Login("initial"));
        await first.WriteAsync(pending);
        await first.WriteAsync(new AccessLog());
        Assert.Equal(1, first.DeferredCount);
        Assert.Equal(1, first.DroppedCount);
        var path = Path.Combine(Folder, $"{pending.EventId:N}.pending");
        Assert.DoesNotContain("private-event", await File.ReadAllTextAsync(path));
        await first.StartAsync(default);
        await first.StopAsync(default);
        Assert.True(File.Exists(path));

        var corrupt = Path.Combine(Folder, $"{Guid.NewGuid():N}.pending");
        await File.WriteAllTextAsync(corrupt, "bad");
        using var second = Create(10);
        await second.StartAsync(default);
        try
        {
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(15));
            while (File.Exists(path) || File.Exists(corrupt)) await Task.Delay(50, timeout.Token);
        }
        finally { await second.StopAsync(default); }
        Assert.True(File.Exists(corrupt + ".invalid"));
        Assert.Equal(1, await db.Orm.Select<LoginLog>().Where(x => x.EventId == pending.EventId).CountAsync());
    }

    public void Dispose() => root.Delete(true);
}
