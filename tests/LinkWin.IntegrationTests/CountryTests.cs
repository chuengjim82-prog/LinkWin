using FreeSql;
using LinkWin.Core.Localization;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class CountryTests(TestDatabase db)
{
    [SqlFact]
    public async Task CountryNamesCodesAndSortOrderUseTheNewSchema()
    {
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(Country), typeof(LangArea), typeof(LangText),
            typeof(LangTextItem), typeof(Language));
        var repo = new CountryRepository(orm, db.User);
        var first = new Country { Code2 = "AA", Code3 = "AAA", SortIndex = 2 };
        var second = new Country { Code2 = "BB", Code3 = "BBB", SortIndex = 1 };
        using (var work = orm.CreateUnitOfWork())
        {
            var tx = work.GetOrBeginTransaction();
            var area = (int)await orm.Insert(new LangArea
            {
                AreaType = LangAreaType.Data, AreaCode = "Basc.Country", AreaName = "国家", CreateTime = DateTime.UtcNow
            }).WithTransaction(tx).ExecuteIdentityAsync();
            foreach (var row in new[] { first, second })
            {
                Assert.Equal(area, await repo.NameAreaAsync(tx, row));
                row.NameLtId = (int)await orm.Insert(new LangText
                {
                    AreaId = area, TextCode = row.Code2, TextName = row.Code2,
                    DefaultVal = "测试国家" + row.Code2, CreateTime = DateTime.UtcNow
                }).WithTransaction(tx).ExecuteIdentityAsync();
                await repo.InsertAsync(row, tx);
                Assert.Equal(area, await repo.NameAreaAsync(tx, row));
            }
            work.Commit();
        }
        var (total, rows) = await repo.PageAsync(1, 1, "测试国家");
        Assert.Equal(2, total);
        Assert.Equal(second.Id, Assert.Single(rows).Id);
        Assert.Equal(first.Id, Assert.Single((await repo.PageAsync(1, 10, "AAA")).items).Id);
        using (var work = orm.CreateUnitOfWork())
        {
            var tx = work.GetOrBeginTransaction();
            var row = await repo.LockAsync(first.Id, tx);
            row.SortIndex = second.SortIndex;
            row.Remark = "更新备注";
            await repo.SaveAsync(row, tx);
            work.Commit();
        }
        var sorted = (await repo.PageAsync(1, 10, "测试国家")).items;
        Assert.Equal(new[] { first.Id, second.Id }, sorted.Select(x => x.Id));
        Assert.Equal(first.NameLtId, sorted[0].NameLtId);
        Assert.Equal("更新备注", (await repo.GetAsync(first.Id))!.Remark);
        using (var work = orm.CreateUnitOfWork())
        {
            var tx = work.GetOrBeginTransaction();
            var row = await repo.LockAsync(first.Id, tx);
            row.IsDeleted = true;
            await repo.SaveAsync(row, tx);
            work.Commit();
        }
        Assert.Null(await repo.GetAsync(first.Id));
        Assert.Equal(second.Id, Assert.Single((await repo.PageAsync(1, 10, "测试国家")).items).Id);
    }
}
