using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;

namespace LinkWin.IntegrationTests;

public class CurrencyTests
{
    [SqlFact]
    public async Task CurrencyNamesSearchAndQuotationLookupsUseBasc()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(Currency), typeof(LangArea), typeof(LangText),
            typeof(LangTextItem), typeof(Language));
        var repo = new CurrencyRepository(orm, db.User);
        var area = (int)await orm.Insert(new LangArea
        {
            AreaType = LangAreaType.Data, AreaCode = "Basc.Currency", AreaName = "币种", CreateTime = DateTime.UtcNow
        }).ExecuteIdentityAsync();
        var english = (int)await orm.Insert(new Language
        {
            LangCode = "en", IsActived = true, CreateTime = DateTime.UtcNow
        }).ExecuteIdentityAsync();
        var yuan = new Currency { Code = "CNY", Symbol = "￥" };
        var riyal = new Currency { Code = "SAR", Symbol = "⃁" };
        using (var work = orm.CreateUnitOfWork())
        {
            var tx = work.GetOrBeginTransaction();
            foreach (var (row, zh, en) in new[] { (yuan, "人民币", "Yuan"), (riyal, "沙币", "Riyal") })
            {
                Assert.Equal(area, await repo.NameAreaAsync(tx, row));
                row.NameLtId = (int)await orm.Insert(new LangText
                {
                    AreaId = area, TextCode = row.Code, TextName = row.Code,
                    DefaultVal = zh, CreateTime = DateTime.UtcNow
                }).WithTransaction(tx).ExecuteIdentityAsync();
                await orm.Insert(new LangTextItem
                {
                    LangTextId = row.NameLtId, LanguageId = english, LangTextVal = en, CreateTime = DateTime.UtcNow
                }).WithTransaction(tx).ExecuteAffrowsAsync();
                await repo.InsertAsync(row, tx);
                Assert.Equal(area, await repo.NameAreaAsync(tx, row));
            }
            work.Commit();
        }

        var (total, rows) = await repo.PageAsync(1, 1, null);
        Assert.Equal(2, total);
        Assert.Equal(riyal.Id, Assert.Single(rows).Id);
        foreach (var search in new[] { "CNY", "人民币", "Yuan", "￥" })
            Assert.Equal(yuan.Id, Assert.Single((await repo.PageAsync(1, 10, search)).items).Id);
        using (var work = orm.CreateUnitOfWork())
        {
            var tx = work.GetOrBeginTransaction();
            var row = await repo.LockAsync(riyal.Id, tx);
            row.NameLtId = 0;
            await Assert.ThrowsAsync<BusinessException>(() => repo.NameAreaAsync(tx, row));
            row.NameLtId = riyal.NameLtId;
            row.IsDeleted = true;
            await repo.SaveAsync(row, tx);
            work.Commit();
        }
        Assert.Null(await repo.GetAsync(riyal.Id));
        Assert.Equal("CNY", Assert.Single(await repo.FindCodesAsync(["CNY", "SAR"])));
    }
}
