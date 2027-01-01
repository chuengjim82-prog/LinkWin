using Cg = LinkWin.Repo.Bzss.FinsCg;
using Xs = LinkWin.Repo.Bzss.FinsXs;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class QuoteTests(TestDatabase db)
{
    [SqlFact]
    public async Task QuoteAndOrderIdsAreInt()
    {
        await db.Sql("""
            IF COL_LENGTH('dbo.tb_FinsCg_BjInfo','Statuss') IS NOT NULL
               OR COL_LENGTH('dbo.tb_FinsXs_BjInfo','Statuss') IS NOT NULL
                THROW 51000, 'Quote status must be stored as Statusi only', 1;
            IF COL_LENGTH('dbo.tb_Order_BaseInfo','Id') <> 4
               OR COL_LENGTH('dbo.tb_Order_ServiceCost','Id') <> 4
               OR COL_LENGTH('dbo.tb_Order_BaseInfo','XsBjInfoId') <> 4
               OR COL_LENGTH('dbo.tb_Order_ServiceCost','ObjectId') <> 4
               OR COL_LENGTH('dbo.tb_Order_ServiceCost','ServItemCostId') <> 4
               OR COL_LENGTH('dbo.tb_Order_ServiceCost','ServStatusId') <> 4
               OR COL_LENGTH('dbo.tb_FinsCg_BjItem','CgBjInfoId') <> 4
               OR COL_LENGTH('dbo.tb_FinsXs_BjItem','XsBjInfoId') <> 4
                THROW 51000, 'Unexpected quote or order ID width', 1;
            """);
        var purchases = new Cg.BjInfoRepository(db.Orm, db.User);
        var lines = new Cg.BjItemRepository(db.Orm, db.User);
        var date = new DateTime(2026, 12, 19);
        int purchase = await purchases.InsertAsync(new()
        {
            Statusi = 1, ServKindId = 1, ServNameId = 1, BjCode = "BUY", BjName = "采购报价", QuoDate = date, BegDate = date, EndDate = date.AddDays(1)
        });
        Assert.Contains((await purchases.PageAsync(1, 20, "草稿")).items, x => x.Id == purchase);
        Assert.Contains((await purchases.PageAsync(1, 20, "采购")).items, x => x.Id == purchase);
        int line = await lines.InsertAsync(new() { FeeItemId = 30, CgBjInfoId = purchase });
        Assert.Equal(purchase, (await lines.GetAsync(line))!.CgBjInfoId);
        Assert.Equal(line, Assert.Single((await lines.PageAsync(1, 20, null, purchase)).items).Id);
        Assert.Empty((await lines.PageAsync(1, 20, null, purchase + 1)).items);
        await lines.SoftDeleteAsync(line);
        Assert.False(await lines.HasItemsAsync(purchase));
        await purchases.SoftDeleteAsync(purchase);

        var sales = new Xs.BjInfoRepository(db.Orm, db.User);
        var saleItems = new Xs.BjItemRepository(db.Orm, db.User);
        int sale = await sales.InsertAsync(new()
        {
            Statusi = 2, ServKindId = 1, ServNameId = 1, BjCode = "SELL", BjName = "销售报价", QuoDate = date, BegDate = date, EndDate = date.AddDays(1)
        });
        Assert.Contains((await sales.PageAsync(1, 20, "待审核")).items, x => x.Id == sale);
        int item = await saleItems.InsertAsync(new() { FeeItemId = 30, XsBjInfoId = sale });
        var row = Assert.Single((await saleItems.PageAsync(1, 20, null, sale)).items);
        Assert.Equal(item, row.Id);
        Assert.Equal(sale, row.XsBjInfoId);
        row.Price = 60;
        await saleItems.UpdateAsync(row);
        Assert.Equal(60m, (await saleItems.GetAsync(item))!.Price);
        await saleItems.SoftDeleteAsync(item);
        await sales.SoftDeleteAsync(sale);
        Assert.Null(await sales.GetAsync(sale));
    }
}
