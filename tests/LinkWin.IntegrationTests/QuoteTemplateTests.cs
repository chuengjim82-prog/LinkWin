using LinkWin.Core.Entities;
using Cg = LinkWin.Repo.Bzss.FinsCg;
using Xs = LinkWin.Repo.Bzss.FinsXs;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class QuoteTemplateTests(TestDatabase db)
{
    [SqlFact]
    public async Task TemplateKeysWorkWithSharedRepositoryAndFilterByParent()
    {
        var purchases = new Cg.BjTplInfoRepository(db.Orm, db.User);
        var purchaseItems = new Cg.BjTplItemRepository(db.Orm, db.User);
        int purchase = await purchases.InsertAsync(new() { ServKindId = 1, ServNameId = 1, BjCode = "P1", BjName = "采购" });
        var purchaseRow = await purchases.GetAsync(purchase);
        Assert.NotNull(purchaseRow);
        Assert.Equal(purchase, purchaseRow.Id);
        purchaseRow.BjName = "更新采购模板";
        await purchases.UpdateAsync(purchaseRow);
        Assert.Equal(purchaseRow.BjName, (await purchases.GetAsync(purchase))!.BjName);
        int purchaseItem = await purchaseItems.InsertAsync(new() { FeeItemId = 30, CgBjTplId = purchase });
        Assert.Equal(purchase, (await purchaseItems.GetAsync(purchaseItem))!.CgBjTplId);
        Assert.Single((await purchaseItems.PageAsync(1, 20, null, purchase)).items);
        Assert.Empty((await purchaseItems.PageAsync(1, 20, null, purchase + 1)).items);
        await purchaseItems.SoftDeleteAsync(purchaseItem);
        Assert.False(await purchaseItems.HasItemsAsync(purchase));
        await purchases.SoftDeleteAsync(purchase);

        var sales = new Xs.BjTplInfoRepository(db.Orm, db.User);
        var saleItems = new Xs.BjTplItemRepository(db.Orm, db.User);
        int sale = await sales.InsertAsync(new() { ServKindId = 1, ServNameId = 1, BjCode = "S1", BjName = "销售" });
        int saleItem = await saleItems.InsertAsync(new() { FeeItemId = 30, XsBjTplId = sale });
        var item = Assert.Single((await saleItems.PageAsync(1, 20, null, sale)).items);
        Assert.Equal(saleItem, item.Id);
        Assert.Equal(sale, item.XsBjTplId);
        Assert.Equal(saleItem, ((IEntity<int>)item).Id);
        await saleItems.SoftDeleteAsync(saleItem);
        Assert.Null(await saleItems.GetAsync(saleItem));
        await sales.SoftDeleteAsync(sale);
    }
}
