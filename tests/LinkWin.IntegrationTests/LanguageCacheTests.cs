using LinkWin.Api.Shared.Services;
using LinkWin.Core.Localization;
using LinkWin.Repository.Localization;
using LinkWin.Service.Localization;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Caching.Memory;

namespace LinkWin.IntegrationTests;

public class LanguageCacheTests
{
    private sealed class Clock : TimeProvider
    {
        private long ticks;
        public override long TimestampFrequency => TimeSpan.TicksPerSecond;
        public override long GetTimestamp() => ticks;
        public void Advance() => ticks += TimeSpan.FromSeconds(6).Ticks;
    }

    [Fact]
    public async Task ConcurrentLoadsShareWorkButCancellationAndFailuresDoNotPoisonTheKey()
    {
        using var memory = new MemoryCache(new MemoryCacheOptions());
        var cache = new LanguageCache(memory);
        var ready = new TaskCompletionSource<string>(TaskCreationOptions.RunContinuationsAsynchronously);
        int loads = 0;
        Task<string> Load() { Interlocked.Increment(ref loads); return ready.Task; }
        var requests = Enumerable.Range(0, 20).Select(_ => cache.GetAsync("same", Load)).ToArray();
        using var cancel = new CancellationTokenSource();
        var waiter = cache.GetAsync("same", Load, cancel.Token);
        cancel.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => waiter);
        ready.SetResult("ok");
        Assert.All(await Task.WhenAll(requests), value => Assert.Equal("ok", value));
        Assert.Equal(1, loads);
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            cache.GetAsync<string>("fail", () => throw new InvalidOperationException()));
        Assert.Equal("retry", await cache.GetAsync("fail", () => Task.FromResult("retry")));
    }

    [SqlFact]
    public async Task TwoInstancesObserveCommittedChangesByModuleAndByName()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        await db.Sql("""
            CREATE TABLE dbo.tb_Basc_Language(Id int,LangCode varchar(10),LngNameNl nvarchar(20),IsFromRtl bit,
                IsDefault bit,IsDeleted bit,IsActived bit,SortIndex int);
            INSERT dbo.tb_Basc_Language VALUES(1,'zh',N'中文',0,1,0,1,1),(2,'en','English',0,0,0,1,2);
            CREATE TABLE dbo.tb_Basc_LangArea(Id int,AreaType tinyint,AppsId int,AreaCode varchar(60),IsDeleted bit);
            INSERT dbo.tb_Basc_LangArea VALUES(1,1,0,'Common',0),(2,1,2,'Common',0),(3,2,0,'Error',0),
                (4,3,0,'City',0),(5,3,0,'Auth.AppsMenu',0),(6,1,0,'Other',0);
            CREATE TABLE dbo.tb_Basc_LangItem(Id int,AreaId int,TextCode varchar(30),DefaultVal nvarchar(250),IsDeleted bit);
            INSERT dbo.tb_Basc_LangItem VALUES(1,1,'Save',N'公共',0),(2,2,'Save',N'应用',0),(3,3,'Fail',N'失败',0),
                (4,4,'Name.1',N'深圳',0),(5,4,'Name.2',N'北京',0),(6,5,'Name.3',N'菜单',0),(7,6,'Load',N'加载',0);
            CREATE TABLE dbo.tb_Basc_LangText(Id int,LangItemId int,LanguageId int,LangTextVal nvarchar(250),IsDeleted bit);
            INSERT dbo.tb_Basc_LangText VALUES(1,1,2,'Public',0),(2,2,2,'App',0),(3,3,2,'Error',0),
                (4,4,2,'Shenzhen',0),(5,5,2,'Beijing',0),(6,6,2,'Menu',0);
            """);
        var script = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Sql", "LanguageCacheVersion.sql"))
            .Replace("DB_NAME()<>'LinkWinBase'", "DB_NAME() NOT LIKE 'LinkWinTests[_]%'");
        await db.Sql(script);
        await db.Sql(script);
        var clock = new Clock();
        using var first = new MemoryCache(new MemoryCacheOptions());
        using var second = new MemoryCache(new MemoryCacheOptions());
        SqlConnection Open() => new(db.Config["Db:Bzss"]);
        var a = new LanguageCache(first, new LanguageVersionSource(Open), clock);
        var b = new LanguageCache(second, new LanguageVersionSource(Open), clock);
        var loads = 0;
        var store = new LanguageStore(() => { Interlocked.Increment(ref loads); return Open(); }, db.User);
        var language = new LanguageContext { Current = new(2, "en", "English", false, false) };
        var local = new LanguageResourceService(store, language, a);
        var remote = new LanguageResourceService(store, language, b);
        Assert.Equal("Public", (await local.GetResourcesAsync(1))["Common"]["Save"]);
        Assert.Equal("App", (await remote.GetResourcesAsync(2))["Common"]["Save"]);
        Assert.Equal("Error", await remote.GetBackendTextAsync(2, "Error", "Fail"));
        var before = (await b.VersionsAsync(default))!;
        var names = await Task.WhenAll(Enumerable.Range(0, 12).Select(_ => remote.GetListAsync([4,5,4])));
        Assert.All(names, x => Assert.Equal("Shenzhen", x[4].DisplayName));
        Assert.Equal(6, loads); // 两次配置、两次前端、一次后台、一次批量名称读取。
        await db.Sql("BEGIN TRAN; UPDATE dbo.tb_Basc_LangText SET LangTextVal='undo' WHERE Id=4; ROLLBACK;");
        clock.Advance();
        Assert.Same(before, await b.VersionsAsync(default));
        await db.Sql("UPDATE dbo.tb_Basc_LangText SET LangTextVal='New' WHERE Id=4;");
        a.Invalidate();
        Assert.Equal("New", await local.GetDisplayTextAsync(4));
        b.Observe(a.Version);
        Assert.Equal("New", await remote.GetDisplayTextAsync(4));
        var count = loads;
        Assert.Equal("Beijing", await remote.GetDisplayTextAsync(5));
        Assert.Equal("Error", await remote.GetBackendTextAsync(2, "Error", "Fail"));
        Assert.Equal("App", (await remote.GetResourcesAsync(2))["Common"]["Save"]);
        Assert.Equal(count, loads);
        Assert.Equal(before.Frontend(2), (await b.VersionsAsync(default))!.Frontend(2));

        await db.Sql("UPDATE dbo.tb_Basc_LangText SET LangTextVal='Changed' WHERE Id=2;");
        clock.Advance();
        Assert.Equal("Changed", (await remote.GetResourcesAsync(2))["Common"]["Save"]);
        var changed = (await b.VersionsAsync(default))!;
        Assert.NotEqual(before.Frontend(2), changed.Frontend(2));
        Assert.Equal(before.Frontend(1), changed.Frontend(1));
        await db.Sql("UPDATE dbo.tb_Basc_LangText SET LangTextVal='Menu2' WHERE Id=6;");
        clock.Advance();
        Assert.NotEqual(changed.Frontend(2), (await b.VersionsAsync(default))!.Frontend(2));
        await db.Sql("UPDATE dbo.tb_Basc_LangText SET IsDeleted=1 WHERE Id=3;");
        clock.Advance();
        Assert.Equal("失败", await remote.GetBackendTextAsync(2, "Error", "Fail"));
        await db.Sql("UPDATE dbo.tb_Basc_Language SET IsActived=0 WHERE Id=2;");
        clock.Advance();
        Assert.Equal("深圳", await remote.GetDisplayTextAsync(4));
        Assert.Equal("应用", (await remote.GetResourcesAsync(2))["Common"]["Save"]);
    }
}
