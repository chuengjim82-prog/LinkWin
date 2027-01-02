using System.Data.Common;
using FreeSql;
using LinkWin.Api.Shared.Services;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Auth;
using LinkWin.Serv.Base.Auth;
using LinkWin.Service.Localization;
using Microsoft.Extensions.Caching.Memory;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class AppsMenuTests(TestDatabase db)
{
    // 只在隔离库中为菜单预留名称，避免正式语言写入路径访问 LinkWinBase。
    private sealed class MenuNames(IFreeSql orm) : ILanguageStore
    {
        private sealed class Session(IFreeSql orm, DbTransaction tx) : ILanguageWriteSession
        {
            public DbTransaction Transaction => tx;
            public async Task<int> CreateAsync(TextChange input) =>
                (int)await orm.Insert(new LangItem { AreaId = input.AreaId, TextCode = input.TextCode,
                    DefaultVal = input.DefaultVal, CreateTime = DateTime.UtcNow })
                    .WithTransaction(tx).ExecuteIdentityAsync();
            public Task UpdateAsync(int id, TextChange input) => Task.CompletedTask;
            public Task DeleteAsync(int id) => throw new NotSupportedException();
        }

        public async Task<T> WriteAsync<T>(Func<ILanguageWriteSession, Task<T>> work, CancellationToken ct, bool business)
        {
            using var unit = orm.CreateUnitOfWork();
            var result = await work(new Session(orm, unit.GetOrBeginTransaction()));
            unit.Commit();
            return result;
        }

        public Task<IReadOnlyList<LanguageOption>> OptionsAsync(CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<LanguageOption>>([LanguageResourceService.Chinese]);
        public Task<List<TranslationRow>> ReadAsync(LangAreaType type, int[]? ids, int? appsId, CancellationToken ct) =>
            Task.FromResult(new List<TranslationRow>());
        public Task<List<int>> SearchAsync(int areaId, string keyword, CancellationToken ct) => throw new NotSupportedException();
    }

    [SqlFact]
    public async Task ExpansionRoundTripsThroughManagementAndNavigation()
    {
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(AppsInfo), typeof(AppsMenu), typeof(LangArea), typeof(LangItem));
        var app = (int)await orm.Insert(new AppsInfo { AppsCode = "MENUTEST", CreateTime = DateTime.UtcNow })
            .ExecuteIdentityAsync();
        await orm.Insert(new LangArea { AreaType = LangAreaType.Data, AreaCode = "Auth.AppsMenu",
            CreateTime = DateTime.UtcNow }).ExecuteAffrowsAsync();
        using var cache = new MemoryCache(new MemoryCacheOptions());
        var texts = new LanguageResourceService(new MenuNames(orm), new LanguageContext(), new LanguageCache(cache));
        var repo = new AppsMenuRepository(orm, db.User);
        var management = new AppsMenuService(repo, texts);
        var navigation = new MenuTreeService(repo, new AppsInfoRepository(orm, db.User), texts);
        var id = await management.CreateAsync(new() { AppsId = app, MenuCode = "dir", MenuType = "dir",
            IsExpand = false, Names = new() { ["zh"] = "目录" } });
        await management.CreateAsync(new() { AppsId = app, ParentId = id, MenuCode = "child", MenuType = "menu",
            Names = new() { ["zh"] = "子菜单" } });
        Assert.False((await management.GetAsync(id))!.IsExpand);
        var root = Assert.Single(await navigation.GetMenuTreeAsync("MENUTEST"));
        Assert.False(root.IsExpand);
        Assert.Null(Assert.Single(root.Children).IsExpand);

        var change = new AppsMenuUpdateDto { AppsId = app, MenuCode = "dir", MenuType = "dir",
            Names = new() { ["zh"] = "新目录" } };
        await management.UpdateAsync(id, change);
        Assert.False(Assert.Single(await navigation.GetMenuTreeAsync("MENUTEST")).IsExpand);
        change.IsExpand = true;
        await management.UpdateAsync(id, change);
        Assert.True(Assert.Single(await navigation.GetMenuTreeAsync("MENUTEST")).IsExpand);
        Assert.True((await management.PageAsync(new() { All = true })).Items.Single(x => x.Id == id).IsExpand);
    }
}
