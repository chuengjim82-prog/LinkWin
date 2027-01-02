using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class CityStationTests
{
    [SqlFact]
    public async Task ListOrdersStationsAndExcludesDeletedRowsBeforePaging()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        db.Orm.CodeFirst.SyncStructure(typeof(CityStation));
        var repository = new CityStationRepository(db.Orm, db.User);

        async Task<int> Add(int order, bool deleted = false)
        {
            var row = new CityStation
            {
                CityId = 10,
                NameLtCn = "测试站点",
                NameLtId = order + 1,
                SortIndex = order,
                IsActived = order > 0,
                IsDeleted = deleted,
                CreatorNic = "test",
                CreateTime = DateTime.UtcNow
            };
            return (int)await db.Orm.Insert(row).ExecuteIdentityAsync();
        }

        var last = await Add(2);
        await Add(-1, deleted: true);
        var first = await Add(0);
        var second = await Add(0);
        var page = await repository.PageAsync(1, 2, null);
        Assert.Equal(3, page.total);
        Assert.Equal(new[] { first, second }, page.items.Select(x => x.Id));
        Assert.Equal(last, Assert.Single((await repository.PageAsync(2, 2, null)).items).Id);
    }
}
