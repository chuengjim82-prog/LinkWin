using Cg = LinkWin.Repo.Bzss.FinsCg;
using Xs = LinkWin.Repo.Bzss.FinsXs;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class QuoteTests(TestDatabase db)
{
    [SqlFact]
    public async Task QuoteIdsAreIntAndOrderIdsRemainBigint()
    {
        await db.Sql("""
            IF COL_LENGTH('dbo.tb_Order_BaseInfo','Id') <> 8
               OR COL_LENGTH('dbo.tb_Order_ServiceCost','Id') <> 8
               OR COL_LENGTH('dbo.tb_Order_BaseInfo','XsBjInfoId') <> 4
               OR COL_LENGTH('dbo.tb_Order_ServiceCost','XsBjItemId') <> 4
               OR COL_LENGTH('dbo.tb_Order_ServiceCost','CgBjItemId') <> 4
               OR COL_LENGTH('dbo.tb_FinsCg_BjItem','CgBjInfoId') <> 4
               OR COL_LENGTH('dbo.tb_FinsXs_BjItem','XsBjInfoId') <> 4
                THROW 51000, 'Unexpected quote or order ID width', 1;
            """);
        var purchases = new Cg.BjInfoRepository(db.Orm, db.User);
        var lines = new Cg.BjItemRepository(db.Orm, db.User);
        var date = new DateTime(2026, 12, 19);
        int purchase = await purchases.InsertAsync(new()
        {
            BjCode = "BUY", BjName = "采购报价", QuoDate = date, BegDate = date, EndDate = date.AddDays(1)
        });
        int line = await lines.InsertAsync(new() { CgBjInfoId = purchase });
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
            BjCode = "SELL", BjName = "销售报价", QuoDate = date, BegDate = date, EndDate = date.AddDays(1)
        });
        int item = await saleItems.InsertAsync(new() { XsBjInfoId = sale });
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
