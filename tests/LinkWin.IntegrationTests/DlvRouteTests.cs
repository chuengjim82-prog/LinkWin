using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Ent.Base.Basc;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class DlvRouteTests
{
    [SqlFact]
    public async Task RoutesRequireAvailablePortsAndCitiesInTheSameCountry()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(DlvRoute), typeof(PodPort), typeof(Country), typeof(City), typeof(LangArea),
            typeof(LangItem), typeof(LangText), typeof(Language));
        // 将基础资料和译文限定在本次隔离库。
        orm.Aop.CommandBefore += (_, e) =>
            e.Command.CommandText = e.Command.CommandText.Replace("LinkWinBase.dbo.", "dbo.").Replace("LinkWinBzss.dbo.", "dbo.");
        var repo = new DlvRouteRepository(orm, db.User);
        var ports = new PodPortRepository(orm, db.User);
        async Task<int> Add<T>(T row) where T : class => (int)await orm.Insert(row).ExecuteIdentityAsync();
        var now = DateTime.UtcNow;
        var country = await Add(new Country { Code2 = "SA", Code3 = "SAU", CreateTime = now });
        var other = await Add(new Country { Code2 = "CN", Code3 = "CHN", CreateTime = now });
        var area = await Add(new LangArea { AreaType = LangAreaType.Data, CreateTime = now });
        var cityName = await Add(new LangItem { AreaId = area, DefaultVal = "利雅得", CreateTime = now });
        var city = await Add(new City { CountryId = country, NameLtId = cityName, CreateTime = now });
        var deletedCity = await Add(new City { CountryId = country, IsDeleted = true, CreateTime = now });
        var name = await Add(new LangItem { AreaId = area, DefaultVal = "吉达港", CreateTime = now });
        var lang = await Add(new Language { LangCode = "en", IsActived = true, CreateTime = now });
        await Add(new LangText { LangItemId = name, LanguageId = lang, LangTextVal = "Jeddah Port", CreateTime = now });

        var port = new PodPort
        {
            CountryId = country, CityId = city, Code = "SAJED", NameLtId = name, NameLtCn = "吉达港",
            IsActived = true, CreateTime = now
        };
        port.Id = await Add(port);
        var inactive = await Add(new PodPort { CountryId = country, Code = "OFF", CreateTime = now });
        var foreign = await Add(new PodPort { CountryId = other, Code = "CN", IsActived = true, CreateTime = now });
        var deleted = await Add(new PodPort { CountryId = country, Code = "DEL", IsActived = true, IsDeleted = true, CreateTime = now });
        var dest = await Add(new City { CountryId = other, CreateTime = now });
        var routeName = await Add(new LangItem { AreaId = area, DefaultVal = "西部快线", CreateTime = now });
        var row = new DlvRoute { CountryId = country, PodPortId = port.Id, DestCityId = city, Code = "JED-RUH",
            NameLtId = routeName, NameLtCn = "西部快线", IsActived = true };
        Assert.Equal(port.Id, Assert.Single(await repo.AvailablePortsAsync(country, default)).Id);

        using (var work = orm.CreateUnitOfWork())
        {
            var tx = work.GetOrBeginTransaction();
            foreach (var id in new[] { inactive, foreign, deleted, 0 })
            {
                row.PodPortId = id;
                await Assert.ThrowsAsync<BusinessException>(() => repo.ValidateReferencesAsync(row, tx));
            }
            row.PodPortId = port.Id;
            foreach (var id in new[] { dest, deletedCity, 0 })
            {
                row.DestCityId = id;
                await Assert.ThrowsAsync<BusinessException>(() => repo.ValidateReferencesAsync(row, tx));
            }
            row.DestCityId = city;
            await repo.ValidateReferencesAsync(row, tx);
            await repo.InsertAsync(row, tx);
            await repo.ValidateReferencesAsync(row, tx);
            var duplicate = new DlvRoute { CountryId = country, PodPortId = port.Id, DestCityId = city, Code = "jed-ruh" };
            await Assert.ThrowsAsync<BusinessException>(() => repo.ValidateReferencesAsync(duplicate, tx));
            await ports.ValidateReferencesAsync(port, tx);
            port.IsActived = false;
            await Assert.ThrowsAsync<BusinessException>(() => ports.ValidateReferencesAsync(port, tx));
            var cities = new LinkWin.Repo.Base.Basc.CityRepository(orm, db.User);
            await Assert.ThrowsAsync<BusinessException>(() => cities.CheckDeliveryRoutesAsync(city, tx));
            work.Commit();
        }
        foreach (var search in new[] { "JED-RUH", "西部快线", "SAJED", "Jeddah", "利雅得" })
        {
            var page = await repo.PageAsync(1, 10, search, country);
            Assert.Equal(1, page.total);
            Assert.Equal(row.Id, Assert.Single(page.items).Id);
        }
        Assert.Equal(name, Assert.Single(await repo.RoutePortsAsync([port.Id], default)).NameLtId);
        Assert.Empty((await repo.PageAsync(1, 10, null, other)).items);
        await orm.Update<DlvRoute>().Set(x => x.IsDeleted, true).Where(x => x.Id == row.Id).ExecuteAffrowsAsync();
        Assert.Empty((await repo.PageAsync(1, 10, null, country)).items);
        using var cleanup = orm.CreateUnitOfWork();
        await ports.ValidateReferencesAsync(port, cleanup.GetOrBeginTransaction());
    }
}
