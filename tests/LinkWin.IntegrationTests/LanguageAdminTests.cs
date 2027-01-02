using FreeSql;
using LinkWin.Api.Shared.Services;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Auth;
using LinkWin.Repo.Base.Basc;
using LinkWin.Repository;
using LinkWin.Repository.Localization;
using LinkWin.Serv.Base.Basc;
using LinkWin.Service;
using LinkWin.Service.Localization;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class LanguageAdminTests(TestDatabase db)
{
    private ServiceProvider BuildServices()
    {
        db.Orm.CodeFirst.SyncStructure(typeof(Language), typeof(LangArea), typeof(LangItem),
            typeof(LangText), typeof(AppsInfo), typeof(User));
        var services = new ServiceCollection();
        services.AddKeyedSingleton<IFreeSql>(DbKeys.Base, db.Orm);
        services.AddSingleton<ICurrentUser>(db.User);
        services.AddMemoryCache();
        services.AddSingleton<ILanguageCache, LanguageCache>();
        services.AddScoped<ICurrentLanguage, LanguageContext>();
        services.AddScoped<OptionScope>();
        // 共享文本写入会跨库访问 LinkWinBase。管理查询只允许访问本测试库。
        services.AddSingleton<ILanguageStore>(new LanguageStore(
            () => throw new InvalidOperationException("禁止测试访问业务库"), db.User));
        services.AddScoped<ILanguageResourceService, LanguageResourceService>();
        services.AddLinkWinRepositories(typeof(LanguageRepository).Assembly);
        services.AddLinkWinServices(typeof(LanguageService).Assembly);
        return services.BuildServiceProvider();
    }

    [SqlFact]
    public async Task MissingBatchRejectsStaleAndExistingValuesAndRollsBack()
    {
        using var services = BuildServices();
        var service = services.GetRequiredService<ILangTextService>();
        var lang = (int)await db.Orm.Insert(new Language
        {
            LangCode = "xx", IsActived = true, CreateTime = DateTime.UtcNow
        }).ExecuteIdentityAsync();
        var area = (int)await db.Orm.Insert(new LangArea
        {
            AreaCode = "Batch", AreaType = LangAreaType.Data, CreateTime = DateTime.UtcNow
        }).ExecuteIdentityAsync();
        async Task<int> Add(string code) => (int)await db.Orm.Insert(new LangItem
        {
            AreaId = area, TextCode = code, DefaultVal = "名称{name}", CreateTime = DateTime.UtcNow
        }).ExecuteIdentityAsync();
        var first = await Add("A");
        var second = await Add("B");
        MissingTranslationInput Row(int id) => new()
        {
            ItemId = id, Original = "名称{name}", LanguageId = lang, LangCode = "xx", Translation = "Name {name}"
        };
        await db.Orm.Insert(new LangText { LangItemId = first, LanguageId = lang,
            LangTextVal = " ", CreateTime = DateTime.UtcNow }).ExecuteAffrowsAsync();
        var stale = Row(first);
        stale.Original = "旧";
        await Assert.ThrowsAsync<BusinessException>(() => service.SaveMissingAsync([stale], default));
        var invalid = Row(first);
        invalid.Translation = "Name";
        await Assert.ThrowsAsync<BusinessException>(() => service.SaveMissingAsync([invalid], default));
        await Assert.ThrowsAsync<BusinessException>(() => service.SaveMissingAsync([Row(first), Row(first)], default));
        Assert.Equal(1, await service.SaveMissingAsync([Row(first)], default));
        await Assert.ThrowsAsync<BusinessException>(() => service.SaveMissingAsync([Row(second), Row(first)], default));
        var repo = services.GetRequiredService<ILangTextRepository>();
        var only = Assert.Single(await repo.ListAsync([first, second], default));
        Assert.Equal("Name {name}", only.LangTextVal);
        Assert.Equal(first, only.LangItemId);
        Assert.Equal(1, await service.SaveMissingAsync([Row(second)], default));
    }

    [SqlFact]
    public async Task DataResourcesCheckBothFunctionAndRoleReferencesInTheWriteTransaction()
    {
        using var services = BuildServices();
        using var scope = services.CreateScope();
        var repo = scope.ServiceProvider.GetRequiredService<IDataInfoRepository>();
        db.Orm.CodeFirst.SyncStructure(typeof(DataInfo), typeof(CrudInfo));
        using var work = db.Orm.CreateUnitOfWork();
        var tx = work.GetOrBeginTransaction();
        using var command = tx.Connection!.CreateCommand();
        command.Transaction = tx;
        command.CommandText = """
            CREATE TABLE dbo.tb_Auth_DataRoleRule (DataInfoId int NOT NULL, IsDeleted bit NOT NULL);
            INSERT dbo.tb_Auth_DataRoleRule VALUES (721,0),(722,1);
            """;
        await command.ExecuteNonQueryAsync();
        Assert.True(await repo.IsReferencedAsync(721, tx));
        Assert.False(await repo.IsReferencedAsync(722, tx));
        var tree = await repo.OpenHierarchyAsync(tx);
        var id = await tree.InsertAsync(new DataInfo { AppsId = 1, DataCode = "Orders", DataType = 2, NameLtId = 1 });
        var feature = new CrudInfo { AppsId = 1, CrudCode = "Read", DataInfoId = id, NameLtId = 2 };
        await db.Orm.Insert(feature).WithTransaction(tx).ExecuteAffrowsAsync();
        Assert.True(await repo.IsReferencedAsync(id, tx));
        work.Rollback();
        Assert.Null(await repo.GetAsync(id));
    }

    [SqlFact]
    public async Task CrudHierarchyPersistsResourceLinksAndRollsBackWithNames()
    {
        using var services = BuildServices();
        using var scope = services.CreateScope();
        var repo = scope.ServiceProvider.GetRequiredService<ICrudInfoRepository>();
        db.Orm.CodeFirst.SyncStructure(typeof(CrudInfo));
        using var work = db.Orm.CreateUnitOfWork();
        var tx = work.GetOrBeginTransaction();
        var area = (int)await db.Orm.Insert(new LangArea
        {
            AreaCode = "Auth.CrudInfo", AreaName = "功能", AreaType = LangAreaType.Data, CreateTime = DateTime.UtcNow
        }).WithTransaction(tx).ExecuteIdentityAsync();
        var text = (int)await db.Orm.Insert(new LangItem
        {
            AreaId = area, TextCode = "Name.1", TextName = "Read", DefaultVal = "读取", CreateTime = DateTime.UtcNow
        }).WithTransaction(tx).ExecuteIdentityAsync();
        Assert.Equal(area, await repo.NameAreaAsync(tx, text));
        var tree = await repo.OpenHierarchyAsync(tx);
        var id = await tree.InsertAsync(new CrudInfo { AppsId = 1, CrudCode = "Read", NameLtId = text });
        var edit = await repo.OpenHierarchyAsync(tx);
        var row = edit.Items.Single(x => x.Id == id);
        Assert.Equal(0, row.DataInfoId);
        row.DataInfoId = 22;
        await edit.UpdateAsync(row);
        var saved = (await repo.OpenHierarchyAsync(tx)).Items.Single(x => x.Id == id);
        Assert.Equal(22, saved.DataInfoId);
        Assert.Equal(text, saved.NameLtId);
        work.Rollback();
        Assert.Null(await repo.GetAsync(id));
    }

    [SqlFact]
    public async Task PublicNamesRequireThePublicDataAreaAndSearchOnlyActiveTranslations()
    {
        using var services = BuildServices();
        using var work = db.Orm.CreateUnitOfWork();
        var tx = work.GetOrBeginTransaction();
        var store = DataNameStore.Public;
        const string code = "Test.SharedName";
        async Task<int> AddArea(int app, LangAreaType type) =>
            (int)await db.Orm.Insert(new LangArea
            {
                AppsId = app, AreaCode = code, AreaName = code, AreaType = type, CreateTime = DateTime.UtcNow
            }).WithTransaction(tx).ExecuteIdentityAsync();
        await AddArea(1, LangAreaType.Data);
        await AddArea(0, LangAreaType.Frontend);
        await Assert.ThrowsAsync<BusinessException>(() => store.RequireAreaAsync(tx, code, null));
        var area = await AddArea(0, LangAreaType.Data);
        Assert.Equal(area, await store.RequireAreaAsync(tx, code, null));
        var text = (int)await db.Orm.Insert(new LangItem
        {
            AreaId = area, TextName = "Test", TextCode = "Name.1", DefaultVal = "测试", CreateTime = DateTime.UtcNow
        }).WithTransaction(tx).ExecuteIdentityAsync();
        Assert.Equal(area, await store.RequireAreaAsync(tx, code, text));
        await Assert.ThrowsAsync<BusinessException>(() => store.RequireAreaAsync(tx, code, -1));

        var lang = (int)await db.Orm.Insert(new Language
        {
            LangCode = "it", LngNameNl = "Italiano", LngNameCn = "意大利语", IsActived = true,
            CreateTime = DateTime.UtcNow
        }).WithTransaction(tx).ExecuteIdentityAsync();
        await db.Orm.Insert(new LangText
        {
            LangItemId = text, LanguageId = lang, LangTextVal = "Prova", CreateTime = DateTime.UtcNow
        }).WithTransaction(tx).ExecuteAffrowsAsync();
        Task<bool> Matches(string kw) => db.Orm.Select<LangText>().WithTransaction(tx)
            .Where(x => x.LangItemId == text)
            .Where(store.Matches(nameof(LangText.LangItemId)), new { kw }).AnyAsync();
        Assert.True(await Matches("测试"));
        Assert.True(await Matches("rov"));
        await db.Orm.Update<Language>().WithTransaction(tx).Set(x => x.IsActived, false)
            .Where(x => x.Id == lang).ExecuteAffrowsAsync();
        Assert.False(await Matches("rov"));
        await db.Orm.Update<LangArea>().WithTransaction(tx).Set(x => x.AreaType, LangAreaType.Frontend)
            .Where(x => x.Id == area).ExecuteAffrowsAsync();
        Assert.False(await Matches("测试"));
        await db.Orm.Update<LangArea>().WithTransaction(tx).Set(x => x.AreaType, LangAreaType.Data)
            .Set(x => x.IsDeleted, true).Where(x => x.Id == area).ExecuteAffrowsAsync();
        Assert.False(await Matches("测试"));
        await db.Orm.Update<LangArea>().WithTransaction(tx).Set(x => x.IsDeleted, false)
            .Where(x => x.Id == area).ExecuteAffrowsAsync();
        await AddArea(0, LangAreaType.Data);
        await Assert.ThrowsAsync<BusinessException>(() => store.RequireAreaAsync(tx, code, text));
        work.Rollback();
    }

    [SqlFact]
    public async Task NamedRepositoryChecksLinksAndKeepsWritesInCallerTransaction()
    {
        using var services = BuildServices();
        db.Orm.CodeFirst.SyncStructure(typeof(OptionItem), typeof(OptionKind));
        using var scope = services.CreateScope();
        var repo = scope.ServiceProvider.GetRequiredService<IOptionItemRepository>();
        using var work = db.Orm.CreateUnitOfWork();
        var tx = work.GetOrBeginTransaction();
        var area = (int)await db.Orm.Insert(new LangArea
        {
            AreaCode = "Basc.OptionItem", AreaName = "Test", AreaType = LangAreaType.Data, CreateTime = DateTime.UtcNow
        }).WithTransaction(tx).ExecuteIdentityAsync();
        var text = (int)await db.Orm.Insert(new LangItem
        {
            AreaId = area, TextCode = "Name.Test", TextName = "Test", DefaultVal = "测试", CreateTime = DateTime.UtcNow
        }).WithTransaction(tx).ExecuteIdentityAsync();
        var row = new OptionItem { NameLtId = text, ItemCode = "Test" };
        await repo.InsertAsync(row, tx);
        var locked = await repo.LockAsync(row.Id, tx);
        Assert.NotNull(locked.CreateTime);
        Assert.Equal(area, await repo.NameAreaAsync(tx, locked));
        locked.ItemCode = "Renamed";
        await repo.SaveAsync(locked, tx);
        Assert.Equal("Renamed", (await repo.LockAsync(row.Id, tx)).ItemCode);
        await repo.InsertAsync(new OptionItem { NameLtId = text, ItemCode = "Other" }, tx);
        await Assert.ThrowsAsync<BusinessException>(() => repo.NameAreaAsync(tx, locked));
        work.Rollback();
        Assert.Null(await repo.GetAsync(row.Id));
    }

    [SqlFact]
    public async Task DefaultSwitchCommitsTogetherAndRollbackPreservesCacheAndAudit()
    {
        using var services = BuildServices();
        var languages = services.GetRequiredService<ILanguageService>();
        var repo = services.GetRequiredService<ILanguageRepository>();
        var cache = Assert.IsType<LanguageCache>(services.GetRequiredService<ILanguageCache>());
        var zh = await languages.SaveAsync(0, new() { LangCode = "zh", IsActived = true, IsDefault = true }, default);
        var previous = AuditChanges.Sink;
        var events = new List<AuditChanges.Change>();
        AuditChanges.Sink = events.Add;
        try
        {
            var version = cache.Version;
            var en = await languages.SaveAsync(0, new() { LangCode = " EN ", IsActived = true, IsDefault = true }, default);
            Assert.NotEqual(version, cache.Version);
            var list = await repo.ListAsync(default);
            Assert.False(list.Single(x => x.Id == zh).IsDefault);
            Assert.Equal("en", Assert.Single(list, x => x.IsDefault).LangCode);
            Assert.Equal(new[] { "Update", "Create" }, events.Select(x => x.Kind));

            version = cache.Version;
            events.Clear();
            await Assert.ThrowsAsync<InvalidOperationException>(() => repo.WriteAsync(async session =>
            {
                var row = new Language { LangCode = "rollback" };
                await session.SaveAsync(row, null);
                throw new InvalidOperationException("模拟提交前失败");
            }, default));
            Assert.DoesNotContain(await repo.ListAsync(default), x => x.LangCode == "rollback");
            Assert.Equal(version, cache.Version);
            Assert.Empty(events);
            await Assert.ThrowsAsync<BusinessException>(() => languages.SaveAsync(en, null, default));

            var fr = await languages.SaveAsync(0, new() { LangCode = "fr", IsActived = true }, default);
            await languages.SaveAsync(fr, null, default);
            Assert.Equal("SoftDelete", events.Last().Kind);
            Assert.DoesNotContain(await repo.ListAsync(default), x => x.Id == fr);
            await Assert.ThrowsAsync<BusinessException>(() =>
                languages.SaveAsync(0, new() { LangCode = "fr", IsActived = true }, default));
        }
        finally { AuditChanges.Sink = previous; }
    }

    [SqlFact]
    public async Task CatalogAndTextPageRespectTreeReferencesAndActiveTranslations()
    {
        using var services = BuildServices();
        var languages = services.GetRequiredService<ILanguageService>();
        var areas = services.GetRequiredService<ILangAreaService>();
        var texts = services.GetRequiredService<ILangItemService>();
        var input = new LangAreaInput { AreaType = LangAreaType.Frontend, AreaCode = "Test", AreaName = "Test" };
        var areaId = await areas.SaveAsync(0, input, default);
        input.ParentId = areaId;
        await Assert.ThrowsAsync<BusinessException>(() => areas.SaveAsync(areaId, input, default));

        var header = new LangItem { AreaId = areaId, TextCode = "Save", DefaultVal = "保存" };
        header.Id = checked((int)await db.Orm.Insert(header).ExecuteIdentityAsync());
        await db.Orm.Insert(new[]
        {
            new LangText { LangItemId = header.Id, LanguageId = 11, LangTextVal = "Apply" },
            new LangText { LangItemId = header.Id, LanguageId = 12, LangTextVal = "Supprimer", IsDeleted = true }
        }).ExecuteAffrowsAsync();

        var catalog = await languages.CatalogAsync(default);
        Assert.Equal(0, catalog.Apps.First().Id);
        Assert.True(catalog.Areas.Single(x => x.Id == areaId).HasTexts);
        await Assert.ThrowsAsync<BusinessException>(() => areas.SaveAsync(areaId, null, default));
        var query = new LangItemQuery { AreaId = areaId, Keyword = "Apply", MissingLanguageId = 12 };
        var page = await texts.PageAsync(query, default);
        Assert.Equal(1, page.Total);
        var item = Assert.Single(page.Items);
        Assert.Equal("Apply", Assert.Single(item.Translations).Value);
        query.MissingLanguageId = 11;
        Assert.Empty((await texts.PageAsync(query, default)).Items);
        query.MissingLanguageId = null;
        query.Keyword = "Supprimer";
        Assert.Empty((await texts.PageAsync(query, default)).Items);
    }
}
