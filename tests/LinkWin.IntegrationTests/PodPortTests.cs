using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Ent.Base.Basc;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class PodPortTests
{
    [SqlFact]
    public async Task ReferencesAndSearchRespectCountryTranslationsAndSoftDeletion()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(PodPort), typeof(Country), typeof(City), typeof(LangArea),
            typeof(LangItem), typeof(LangText), typeof(Language));
        // 将基础资料和译文限定在本次隔离库。
        orm.Aop.CommandBefore += (_, e) =>
            e.Command.CommandText = e.Command.CommandText.Replace("LinkWinBase.dbo.", "dbo.");
        var repo = new PodPortRepository(orm, db.User);
        async Task<int> Add<T>(T row) where T : class => (int)await orm.Insert(row).ExecuteIdentityAsync();
        var now = DateTime.UtcNow;
        var country = await Add(new Country { Code2 = "SA", Code3 = "SAU", CreateTime = now });
        var other = await Add(new Country { Code2 = "CN", Code3 = "CHN", CreateTime = now });
        var area = await Add(new LangArea { AreaType = LangAreaType.Data, CreateTime = now });
        var cityName = await Add(new LangItem { AreaId = area, DefaultVal = "吉达", CreateTime = now });
        var city = await Add(new City { CountryId = country, NameLtId = cityName, CreateTime = now });
        var deletedCity = await Add(new City { CountryId = country, IsDeleted = true, CreateTime = now });
        var name = await Add(new LangItem { AreaId = area, DefaultVal = "吉达港", CreateTime = now });
        var lang = await Add(new Language { LangCode = "en", IsActived = true, CreateTime = now });
        await Add(new LangText { LangItemId = name, LanguageId = lang, LangTextVal = "Jeddah Port", CreateTime = now });

        var row = new PodPort { CountryId = country, CityId = city, Code = "SAJED", NameLtId = name, NameLtCn = "吉达港" };
        using (var work = orm.CreateUnitOfWork())
        {
            var tx = work.GetOrBeginTransaction();
            await repo.ValidateReferencesAsync(row, tx);
            await repo.InsertAsync(row, tx);
            await repo.ValidateReferencesAsync(row, tx);
            var duplicate = new PodPort { CountryId = country, CityId = city, Code = "sajed" };
            await Assert.ThrowsAsync<BusinessException>(() => repo.ValidateReferencesAsync(duplicate, tx));
            row.CountryId = other;
            await Assert.ThrowsAsync<BusinessException>(() => repo.ValidateReferencesAsync(row, tx));
            row.CountryId = country;
            row.CityId = deletedCity;
            await Assert.ThrowsAsync<BusinessException>(() => repo.ValidateReferencesAsync(row, tx));
            work.Commit();
        }
        var cities = await repo.CityNameIdsAsync([city, deletedCity], default);
        Assert.Equal(cityName, cities[city]);
        Assert.False(cities.ContainsKey(deletedCity));
        var page = await repo.PageAsync(1, 10, "Jeddah", country);
        Assert.Equal(1, page.total);
        Assert.Equal(row.Id, Assert.Single(page.items).Id);
        Assert.Empty((await repo.PageAsync(1, 10, null, other)).items);
        await orm.Update<PodPort>().Set(x => x.IsDeleted, true).Where(x => x.Id == row.Id).ExecuteAffrowsAsync();
        Assert.Empty((await repo.PageAsync(1, 10, null, country)).items);
    }
}
