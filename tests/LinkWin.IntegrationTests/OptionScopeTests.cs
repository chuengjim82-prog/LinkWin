using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class OptionScopeTests
{
    [SqlFact]
    public async Task AppManagementOnlySeesAndLocksItsOwnOptions()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        db.Orm.CodeFirst.SyncStructure(typeof(OptionKind), typeof(OptionItem));
        await db.Sql("""
            CREATE TABLE dbo.tb_Auth_AppsInfo(Id int PRIMARY KEY, AppsCode varchar(20), IsDeleted bit);
            INSERT dbo.tb_Auth_AppsInfo VALUES(17,'BZSS',0),(18,'BASE',0);
            """);
        var scope = new OptionScope { AppsId = 17 };
        var kinds = new OptionKindRepository(db.Orm, db.User, scope);
        var items = new OptionItemRepository(db.Orm, db.User, scope);
        foreach (var owner in new[] { 0, 18, 17 })
        {
            var kindId = (int)await db.Orm.Insert(new OptionKind { AppsId = owner, KindCode = "K" + owner }).ExecuteIdentityAsync();
            var itemId = (int)await db.Orm.Insert(new OptionItem { KindId = kindId, ItemCode = "X" }).ExecuteIdentityAsync();
            using var unit = db.Orm.CreateUnitOfWork();
            var tx = unit.GetOrBeginTransaction();
            if (owner == 17)
            {
                Assert.Equal(owner, (await kinds.LockAsync(kindId, tx)).AppsId);
                Assert.Equal(kindId, (await items.LockAsync(itemId, tx)).KindId);
                var input = new OptionKind { AppsId = 18, KindCode = "NEW" };
                await kinds.ValidateAsync(tx, input);
                Assert.Equal(17, input.AppsId);
            }
            else
            {
                Assert.Null(await kinds.GetAsync(kindId));
                Assert.Null(await items.GetAsync(itemId));
                Assert.Empty((await items.PageAsync(1, 20, null, kindId)).items);
                await Assert.ThrowsAsync<BusinessException>(() => kinds.LockAsync(kindId, tx));
                await Assert.ThrowsAsync<BusinessException>(() => items.LockAsync(itemId, tx));
            }
        }
        Assert.Equal(1, (await kinds.PageAsync(1, 20, null, null)).total);
        Assert.Equal(0, (await kinds.PageAsync(1, 20, null, 0)).total);
        Assert.Equal(1, (await items.PageAsync(1, 20, null, null)).total);
        scope.AppsId = null;
        Assert.Equal(3, (await kinds.PageAsync(1, 20, null, null)).total);
        Assert.Equal(3, (await items.PageAsync(1, 20, null, null)).total);
        Assert.True(await kinds.ResolveAsync("BZSS", "K0", default) > 0);
    }
}
