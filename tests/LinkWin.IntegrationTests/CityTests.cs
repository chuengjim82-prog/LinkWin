using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;

namespace LinkWin.IntegrationTests;

public class CityTests
{
    [SqlFact]
    public async Task CitySearchUsesLinkedNamesAndStaysWithinTheSelectedCountry()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(City), typeof(Country), typeof(LangArea), typeof(LangText),
            typeof(LangTextItem), typeof(Language));
        var cities = new CityRepository(orm, db.User);
        var countries = new CountryRepository(orm, db.User);
        var area = (int)await orm.Insert(new LangArea
        {
            AreaType = LangAreaType.Data, AreaCode = "Basc.City", AreaName = "城市", CreateTime = DateTime.UtcNow
        }).ExecuteIdentityAsync();
        var english = (int)await orm.Insert(new Language
        {
            LangCode = "en", IsActived = true, CreateTime = DateTime.UtcNow
        }).ExecuteIdentityAsync();
        var china = new Country { Code2 = "CN", Code3 = "CHN" };
        var saudi = new Country { Code2 = "SA", Code3 = "SAU" };
        var shenzhen = new City { Remark = "南山" };
        var riyadh = new City();
        using (var work = orm.CreateUnitOfWork())
        {
            var tx = work.GetOrBeginTransaction();
            foreach (var (row, country, zh, en) in new[]
                     { (shenzhen, china, "深圳", "Shenzhen"), (riyadh, saudi, "利雅得", "Riyadh") })
            {
                await countries.InsertAsync(country, tx);
                row.CountryId = (await countries.LockAsync(country.Id, tx)).Id;
                Assert.Equal(area, await cities.NameAreaAsync(tx, row));
                row.NameLtId = (int)await orm.Insert(new LangText
                {
                    AreaId = area, TextCode = $"Pending.{Guid.NewGuid():N}", TextName = "City",
                    DefaultVal = zh, CreateTime = DateTime.UtcNow
                }).WithTransaction(tx).ExecuteIdentityAsync();
                await orm.Insert(new LangTextItem
                {
                    LangTextId = row.NameLtId, LanguageId = english, LangTextVal = en, CreateTime = DateTime.UtcNow
                }).WithTransaction(tx).ExecuteAffrowsAsync();
                await cities.InsertAsync(row, tx);
                await orm.Update<LangText>().WithTransaction(tx).Where(t => t.Id == row.NameLtId)
                    .Set(t => t.TextCode, $"Name.{row.Id}").Set(t => t.TextName, $"City.{row.Id}")
                    .ExecuteAffrowsAsync();
                Assert.Equal(area, await cities.NameAreaAsync(tx, row));
            }
            await Assert.ThrowsAsync<BusinessException>(() => countries.LockAsync(-1, tx));
            work.Commit();
        }

        var (total, page) = await cities.PageAsync(1, 1, null);
        Assert.Equal(2, total);
        Assert.Equal(riyadh.Id, Assert.Single(page).Id);
        Assert.Equal(shenzhen.Id, Assert.Single((await cities.PageAsync(1, 10, null, china.Id)).items).Id);
        foreach (var term in new[] { "深圳", "Shenzhen", "南山" })
        {
            var result = await cities.PageAsync(1, 10, term, china.Id);
            Assert.Equal(shenzhen.NameLtId, Assert.Single(result.items).NameLtId);
            Assert.Empty((await cities.PageAsync(1, 10, term, saudi.Id)).items);
        }
        using (var work = orm.CreateUnitOfWork())
        {
            var tx = work.GetOrBeginTransaction();
            var row = await cities.LockAsync(riyadh.Id, tx);
            row.NameLtId = shenzhen.NameLtId;
            await Assert.ThrowsAsync<BusinessException>(() => cities.NameAreaAsync(tx, row));
            row.NameLtId = riyadh.NameLtId;
            row.IsDeleted = true;
            await cities.SaveAsync(row, tx);
            work.Commit();
        }
        Assert.Null(await cities.GetAsync(riyadh.Id));
        Assert.Empty((await cities.PageAsync(1, 10, null, saudi.Id)).items);
    }
}
