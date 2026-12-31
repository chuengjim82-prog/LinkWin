using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class Serv6StatusTests
{
    [SqlFact]
    public async Task SubtypeFilterDistinguishesGeneralAndAllBeforePaging()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        db.Orm.CodeFirst.SyncStructure(typeof(Serv6Status));
        static Serv6Status Status(int type, byte sort, int item = 10) => new()
        {
            ServKindId = 1, ServItemId = item, ServTypeId = type, StatusLevel = 2,
            Statuss = $"Sea.{sort}", Statusi = sort, SortIndex = sort, CreateTime = DateTime.UtcNow
        };
        await db.Orm.Insert(new[] { Status(0, 1), Status(7, 2), Status(8, 3), Status(7, 4), Status(7, 5, 11) })
            .ExecuteAffrowsAsync();

        var repo = new Serv6StatusRepository(db.Orm, db.User);
        Assert.Equal(4, (await repo.PageAsync(1, 20, null, 2, 1, 10)).total);
        Assert.Equal(0, Assert.Single((await repo.PageAsync(1, 20, null, 2, 1, 10, 0)).items).ServTypeId);
        var page = await repo.PageAsync(2, 1, null, 2, 1, 10, 7);
        Assert.Equal(2, page.total);
        Assert.Equal("Sea.4", Assert.Single(page.items).Statuss);
    }
}
