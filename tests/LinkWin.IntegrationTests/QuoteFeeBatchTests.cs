using LinkWin.Core.Dtos;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Repo.Bzss.FinsCg;
using LinkWin.Serv.Bzss.FinsCg;
using LinkWin.Dtos.Bzss.FinsCg;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class QuoteFeeBatchTests(TestDatabase db)
{
    [SqlFact]
    public async Task FeesMustMatchDirectionKindAndSubtypeAndSaveTogether()
    {
        await db.Sql("""
            ALTER TABLE dbo.tb_Base_Serv3Name ADD IsBuy bit NOT NULL DEFAULT 1;
            CREATE TABLE dbo.vw_Finis_FeeItemX (
                FeeItemId int,ServKindId int,ServTypeId int,FeeItemIsActived bit,IsBuy bit,IsSale bit,IsDeleted bit);
            INSERT dbo.vw_Finis_FeeItemX VALUES
              (31,1,0,1,1,0,0),(32,1,11,1,1,1,0),(33,1,12,1,1,1,0),
              (34,2,11,1,1,1,0),(35,1,11,0,1,1,0),(36,1,11,1,0,1,0),(37,1,0,1,1,1,1);
            ALTER TABLE dbo.tb_FinsCg_BjTplItem ADD CONSTRAINT CK_BatchPrice CHECK (Price <> 12345);
            """);

        var templates = new BjTplInfoRepository(db.Orm, db.User);
        var items = new BjTplItemRepository(db.Orm, db.User);
        var sales = new LinkWin.Repo.Bzss.FinsXs.BjItemRepository(db.Orm, db.User);
        var service = new BjTplItemService(items, templates, new Serv3NameRepository(db.Orm, db.User));
        int id = await templates.InsertAsync(new() { BjCode = "BATCH", BjName = "批量", ServKindId = 1, ServTypeId = 11 });
        BjTplItemCreateDto Line(int fee, decimal price = 12) => new()
            { CgBjTplId = id, ServNameId = 1, FeeItemId = fee, Price = price, Unit = "票" };

        Assert.True(await items.AllowsFeeAsync(1, 0, 31));
        Assert.False(await items.AllowsFeeAsync(1, 0, 32));
        Assert.True(await sales.AllowsFeeAsync(1, 11, 36));
        Assert.False(await sales.AllowsFeeAsync(1, 11, 31));
        foreach (int invalid in new[] { 31, 33, 34, 35, 36, 37 })
            await Assert.ThrowsAsync<BusinessException>(() => service.CreateBatchAsync([Line(31), Line(invalid)]));

        var error = await Record.ExceptionAsync(() => service.CreateBatchAsync([Line(31), Line(32, 12345)]));
        Assert.Contains("CK_BatchPrice", error?.ToString() ?? "");
        Assert.Empty((await items.PageAsync(1, 20, null, id)).items);
        var saved = await service.CreateBatchAsync([Line(31), Line(32, 20)]);
        Assert.Equal(2, saved.Count);
        Assert.All(saved, row => Assert.True(row.Id > 0));
        Assert.Equal(20, saved.Single(x => x.FeeItemId == 32).Price);
        Assert.Equal(2, (await items.PageAsync(1, 20, null, id)).total);
    }
}
