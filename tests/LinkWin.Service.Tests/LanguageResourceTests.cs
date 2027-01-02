using LinkWin.Dtos.Base.Basc;
using LinkWin.Core.Localization;
using LinkWin.Service.Localization;

namespace LinkWin.Service.Tests;

public class LanguageResourceTests
{
    [Fact]
    public async Task ChineseDisplayOnlyReadsMissingOrConflictingCopies()
    {
        var store = new Store();
        var context = new TestContext { Current = LanguageResourceService.Chinese };
        var service = new LanguageResourceService(store, context, new Cache());
        var names = await service.ResolveDisplayNamesAsync([(7, "海运"), (7, "海运"), (0, "无效")]);
        Assert.Equal("海运", Assert.Single(names).Value);
        Assert.Empty(store.Reads);

        names = await service.ResolveDisplayNamesAsync([(7, "海运"), (9, " "), (9, null)]);
        Assert.Equal("数据", names[9]);
        Assert.Equal("海运", names[7]);
        names = await service.ResolveDisplayNamesAsync([(9, "旧"), (9, "新")]);
        Assert.Equal("数据", names[9]);
        Assert.Equal(2, store.Reads.Count);
    }

    [Theory]
    [InlineData("en", "Data")]
    [InlineData("ar", "数据")]
    public async Task OtherLanguagesUseTranslationsAndNormalFallback(string code, string expected)
    {
        var context = new TestContext { Current = new(3, code, code, false, false) };
        var service = new LanguageResourceService(new Store { Translate = true }, context, new Cache());
        var names = await service.ResolveDisplayNamesAsync([(9, "副本"), (9, "副本")]);
        Assert.Equal(expected, names[9]);
    }

    [Fact]
    public async Task ResourceCacheSeparatesTypesAppsAndLanguagesAndResolvesOverrides()
    {
        var store = new Store();
        var context = new TestContext();
        var service = new LanguageResourceService(store, context, new Cache());

        Assert.Equal("App", (await service.GetResourcesAsync(5))["Common"]["Save"]);
        Assert.Equal("Server", await service.GetBackendTextAsync(5, "common", "save"));
        Assert.Equal("App", (await service.GetResourcesAsync(5))["Common"]["Save"]);
        Assert.Equal("Public", (await service.GetResourcesAsync(6))["Common"]["Save"]);
        context.Current = LanguageResourceService.Chinese;
        Assert.Equal("应用", (await service.GetResourcesAsync(5))["Common"]["Save"]);
        Assert.Equal("数据", await service.GetDisplayTextAsync(9));
        Assert.Equal(new[] { LangAreaType.Frontend, LangAreaType.Backend, LangAreaType.Frontend,
            LangAreaType.Frontend, LangAreaType.Data }, store.Reads);
    }

    [Fact]
    public async Task DataNamesBatchDuplicatesAndKeepTheMissingNameFallback()
    {
        var store = new Store();
        var service = new LanguageResourceService(store, new TestContext(), new Cache());
        List<OptionKindDto> items = [new() { NameLtId = 9 }, new() { NameLtId = 9 }, new() { KindCode = "Missing" }];
        await DataNames.ResolveAsync(service, items, default, x => x.KindCode);
        Assert.Equal(new[] { "数据", "数据", "Missing" }, items.Select(x => x.DisplayName));
        Assert.Equal("数据", items[0].Names["zh"]);
        Assert.Empty(items[2].Names);
        Assert.Single(store.Reads);
    }

    private class TestContext : ICurrentLanguage
    {
        public LanguageOption Current { get; set; } = new(2, "en", "English", false, false);
    }

    private class Cache : ILanguageCache
    {
        private readonly Dictionary<string, object> values = [];
        public async Task<T> GetAsync<T>(string key, Func<Task<T>> load, CancellationToken ct = default) where T : class
        {
            if (values.TryGetValue(key, out var value)) return (T)value;
            var result = await load();
            values.Add(key, result);
            return result;
        }

        public void Invalidate() => values.Clear();
    }

    private class Store : ILanguageStore
    {
        public bool Translate { get; init; }
        public List<LangAreaType> Reads { get; } = [];
        public Task<IReadOnlyList<LanguageOption>> OptionsAsync(CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<LanguageOption>>([LanguageResourceService.Chinese]);

        public Task<List<TranslationRow>> ReadAsync(LangAreaType type, int[]? ids, int? appsId, CancellationToken ct)
        {
            Reads.Add(type);
            List<TranslationRow> rows = [];
            if (type == LangAreaType.Data)
            {
                Assert.Null(appsId);
                Assert.Equal(new int[] { 9 }, ids);
                rows.Add(new(9, 5, "Fees", "Item", "数据", "en", Translate ? "Data" : null));
            }
            else
            {
                Assert.Null(ids);
                if (type == LangAreaType.Frontend && appsId == 5)
                    rows.Add(new(2, 5, "Common", "Save", "应用", "en", "App"));
                rows.Add(new(1, 0, "Common", "Save", "公共", "en", type == LangAreaType.Backend ? "Server" : "Public"));
            }
            return Task.FromResult(rows);
        }

        public Task<List<int>> SearchAsync(int areaId, string keyword, CancellationToken ct) => throw new NotSupportedException();
        public Task<T> WriteAsync<T>(Func<ILanguageWriteSession, Task<T>> work, CancellationToken ct, bool business = false) =>
            throw new NotSupportedException();
    }
}
