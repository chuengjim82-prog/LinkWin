using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Ent.Base.Basc;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class DlvStationTests
{
    [SqlFact]
    public async Task RoutesOnlyAcceptDistinctEnabledStationsInTheirCountry()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(City), typeof(DlvStation), typeof(DlvRoute), typeof(CityStation),
            typeof(LangArea), typeof(LangItem), typeof(LangText), typeof(Language));
        orm.Aop.CommandBefore += (_, e) =>
            e.Command.CommandText = e.Command.CommandText.Replace("LinkWinBase.dbo.", "dbo.").Replace("LinkWinBzss.dbo.", "dbo.");
        var links = new DlvStationRepository(orm, db.User);
        var routes = new DlvRouteRepository(orm, db.User);
        var stations = new CityStationRepository(orm, db.User);
        async Task<int> Add<T>(T row) where T : class => (int)await orm.Insert(row).ExecuteIdentityAsync();
        var now = DateTime.UtcNow;
        var area = await Add(new LangArea { AreaType = LangAreaType.Data, CreateTime = now });
        var en = await Add(new Language { LangCode = "en", IsActived = true, CreateTime = now });
        var routeName = await Add(new LangItem { AreaId = area, DefaultVal = "快线", CreateTime = now });
        var stopName = await Add(new LangItem { AreaId = area, DefaultVal = "北站", CreateTime = now });
        await Add(new LangText { LangItemId = stopName, LanguageId = en, LangTextVal = "North", CreateTime = now });
        var cityName = await Add(new LangItem { AreaId = area, DefaultVal = "沿途城市", CreateTime = now });
        var destination = await Add(new City { CountryId = 11, CreateTime = now });
        var transit = await Add(new City { CountryId = 11, NameLtId = cityName, CreateTime = now });
        var foreign = await Add(new City { CountryId = 22, CreateTime = now });
        var closed = await Add(new City { CountryId = 11, IsDeleted = true, CreateTime = now });
        Task<int> Route(string code, bool active = true) => Add(new DlvRoute
        {
            DestCityId = destination, CountryId = 11, Code = code, NameLtId = routeName, IsActived = active, CreateTime = now
        });
        Task<int> Station(int city, bool active = true, bool deleted = false) => Add(new CityStation
        {
            CityId = city, IsActived = active, NameLtId = stopName, IsDeleted = deleted, CreateTime = now
        });
        var routeId = await Route("EXP");
        var other = await Route("STD");
        var inactive = await Route("OFF", false);
        var stop = await Station(transit);
        var wrong = await Station(foreign);
        var removed = await Station(closed);
        var last = await Station(destination);
        var off = await Station(transit, false);
        var deleted = await Station(transit, deleted: true);
        Assert.Equal(2, (await links.RoutesAsync(null, default)).Count);
        Assert.Empty(await links.StationsAsync(inactive, default));
        var available = await links.StationsAsync(routeId, default);
        Assert.Equal(new[] { last, stop }, available.Select(x => x.Id));
        Assert.Equal(cityName, available.Single(x => x.Id == stop).CityNameLtId);

        DlvStation Link(int route, int station) => new()
        {
            DlvRouteId = route, CityStationId = station, IsActived = true, SortIndex = 2, Remark = "晚班"
        };
        foreach (var id in new[] { 0, inactive, int.MaxValue })
            await Assert.ThrowsAsync<BusinessException>(() => links.SaveAsync(Link(id, stop)));
        foreach (var id in new[] { 0, wrong, removed, off, deleted, int.MaxValue })
            await Assert.ThrowsAsync<BusinessException>(() => links.SaveAsync(Link(routeId, id)));
        var first = await links.SaveAsync(Link(routeId, stop));
        await Assert.ThrowsAsync<BusinessException>(() => links.SaveAsync(Link(routeId, stop)));
        var second = await links.SaveAsync(Link(other, stop));
        var pricing = await links.PricingLinksAsync(default);
        Assert.Equal(stop, Assert.Single(pricing, x => x.DlvRouteId == routeId).CityStationId);
        Assert.Equal(stop, Assert.Single(pricing, x => x.DlvRouteId == other).CityStationId);
        var original = await links.GetAsync(first);
        Assert.NotNull(original);
        var edit = Link(routeId, stop);
        edit.Id = first;
        edit.DlvRouteId = other;
        await Assert.ThrowsAsync<BusinessException>(() => links.SaveAsync(edit, original));
        edit.DlvRouteId = routeId;
        edit.SortIndex = 7;
        edit.IsActived = false;
        await links.SaveAsync(edit, original);
        Assert.Equal(7, (await links.GetAsync(first))?.SortIndex);
        Assert.Equal(second, Assert.Single((await links.PageAsync(new() { Size = 1 })).items).Id);
        foreach (var kw in new[] { "EXP", "快线", "北站", "North", "晚班", "沿途城市" })
        {
            var result = await links.PageAsync(new DlvStationQueryDto { Keyword = kw, DlvRouteId = routeId });
            Assert.Equal(1, result.total);
            Assert.Equal(first, Assert.Single(result.items).Id);
        }
        Assert.Equal(stopName, Assert.Single(await links.StationNamesAsync([stop], default)).NameLtId);
        using (var work = orm.CreateUnitOfWork())
        {
            var tx = work.GetOrBeginTransaction();
            var cities = new LinkWin.Repo.Base.Basc.CityRepository(orm, db.User);
            await Assert.ThrowsAsync<BusinessException>(() => cities.CheckDeliveryRoutesAsync(transit, tx));
            await Assert.ThrowsAsync<BusinessException>(() => routes.CheckStationsAsync(routeId, tx));
            await Assert.ThrowsAsync<BusinessException>(() => stations.CheckDeliveryRoutesAsync(stop, tx));
        }
        Assert.Equal(1, await links.SoftDeleteAsync(first));
        Assert.Null(await links.GetAsync(first));
        Assert.Empty((await links.PageAsync(new() { DlvRouteId = routeId })).items);
        await links.SoftDeleteAsync(second);
        using (var work = orm.CreateUnitOfWork())
        {
            await routes.CheckStationsAsync(routeId, work.GetOrBeginTransaction());
            await stations.CheckDeliveryRoutesAsync(stop, work.GetOrBeginTransaction());
        }
        Assert.True(await links.SaveAsync(Link(routeId, stop)) > 0);
    }
}
