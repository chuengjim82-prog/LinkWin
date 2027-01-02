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
            CREATE TABLE dbo.tb_Basc_Currency (Code varchar(50), IsDeleted bit);
            INSERT dbo.tb_Basc_Currency VALUES ('CNY',0),('USD',1);
            ALTER TABLE dbo.tb_FinsCg_BjTplItem ADD CONSTRAINT CK_BatchPrice CHECK (Price <> 12345);
            """);

        var templates = new BjTplInfoRepository(db.Orm, db.User);
        var items = new BjTplItemRepository(db.Orm, db.User);
        var sales = new LinkWin.Repo.Bzss.FinsXs.BjItemRepository(db.Orm, db.User);
        var products = new Serv3NameRepository(db.Orm, db.User);
        var currencies = new LinkWin.Repo.Base.Basc.CurrencyRepository(db.Orm, db.User);
        var service = new BjTplItemService(items, templates, products, currencies);
        var headers = new BjTplInfoService(templates, items, new Serv2TypeRepository(db.Orm, db.User), products);
        await Assert.ThrowsAsync<BusinessException>(() => headers.CreateAsync(new()
            { BjCode = "EMPTY", BjName = "未选产品", ServKindId = 1 }));
        int legacy = await templates.InsertAsync(new() { BjCode = "OLD", BjName = "历史模板", ServKindId = 1 });
        Assert.Null((await headers.GetAsync(legacy))!.ServNameId);
        await Assert.ThrowsAsync<BusinessException>(() => service.CreateAsync(new()
            { CgBjTplId = legacy, FeeItemId = 31, Unit = "票" }));
        int id = await templates.InsertAsync(new() { BjCode = "BATCH", BjName = "批量", ServKindId = 1, ServTypeId = 11, ServNameId = 1 });
        BjTplItemCreateDto Line(int fee, decimal price = 12) => new()
            { CgBjTplId = id, FeeItemId = fee, Price = price, Unit = "票" };

        Assert.True(await items.AllowsFeeAsync(1, 0, 1, 31));
        Assert.True(await items.AllowsFeeAsync(1, 13, 1, 32));
        Assert.False(await items.AllowsFeeAsync(1, 0, 1, 32));
        Assert.False(await items.AllowsFeeAsync(1, 12, 1, 32));
        Assert.False(await items.AllowsFeeAsync(1, 0, 1, 40));
        Assert.False(await items.AllowsFeeAsync(1, 0, 1, 39));
        Assert.True(await items.AllowsFeeAsync(1, 0, 2, 39));
        Assert.True(await items.AllowsFeeAsync(1, 12, 1, 31));
        Assert.True(await sales.AllowsFeeAsync(1, 11, 1, 36));
        Assert.False(await sales.AllowsFeeAsync(1, 11, 1, 31));
        foreach (int invalid in new[] { 31, 33, 34, 35, 36, 37, 38, 39 })
            await Assert.ThrowsAsync<BusinessException>(() => service.CreateBatchAsync([Line(31), Line(invalid)]));

        var error = await Record.ExceptionAsync(() => service.CreateBatchAsync([Line(31), Line(32, 12345)]));
        Assert.Contains("CK_BatchPrice", error?.ToString() ?? "");
        Assert.Empty((await items.PageAsync(1, 20, null, id)).items);
        var first = Line(31);
        first.Currency = "USD";
        await Assert.ThrowsAsync<BusinessException>(() => service.CreateBatchAsync([first, Line(32)]));
        first.Currency = " cny ";
        var saved = await service.CreateBatchAsync([first, Line(32, 20)]);
        Assert.Equal("CNY", saved.Single(x => x.FeeItemId == 31).Currency);
        Assert.Equal("", saved.Single(x => x.FeeItemId == 32).Currency);
        Assert.Equal(2, saved.Count);
        Assert.All(saved, row => Assert.True(row.Id > 0));
        Assert.Equal(20, saved.Single(x => x.FeeItemId == 32).Price);
        var lineId = saved.Single(x => x.FeeItemId == 31).Id;
        BjTplItemUpdateDto Update(int fee, string unit) => new()
            { CgBjTplId = id, FeeItemId = fee, Unit = unit, Price = 25, Currency = "CNY" };
        await Assert.ThrowsAsync<BusinessException>(() => service.UpdateAsync(lineId, Update(32, "票")));
        await Assert.ThrowsAsync<BusinessException>(() => service.UpdateAsync(lineId, Update(31, "箱")));
        await service.UpdateAsync(lineId, Update(31, "票"));
        Assert.Equal(25m, (await service.GetAsync(lineId))!.Price);
        var step = Update(31, "票");
        step.PriceMode = 3;
        step.Tiers = [new() { BegQty = 1, EndQty = 5, Price = 10 }, new() { BegQty = 7, EndQty = 10, Price = 8.125m }];
        await Assert.ThrowsAsync<BusinessException>(() => service.UpdateAsync(lineId, step));
        step.Tiers[1].BegQty = 5;
        await Assert.ThrowsAsync<BusinessException>(() => service.UpdateAsync(lineId, step));
        step.Tiers[1].BegQty = 6;
        await service.UpdateAsync(lineId, step);
        var priced = (await service.GetAsync(lineId))!;
        Assert.Equal(0, priced.Price);
        Assert.Equal(8.125m, priced.Tiers[1].Price);
        await db.Sql("""
            CREATE TABLE dbo.tb_Base_DlvRoute (Id int, IsDeleted bit, IsActived bit);
            CREATE TABLE dbo.tb_Base_CityStation (Id int, IsDeleted bit, IsActived bit);
            CREATE TABLE dbo.tb_Base_DlvStation (DlvRouteId int, CityStationId int, IsDeleted bit, IsActived bit);
            INSERT dbo.tb_Base_DlvRoute VALUES (11,0,1);
            INSERT dbo.tb_Base_CityStation VALUES (21,0,1),(22,0,1);
            INSERT dbo.tb_Base_DlvStation VALUES (11,21,0,1),(11,22,0,0);
            """);
        var route = Update(31, "票");
        route.PriceMode = 4;
        await Assert.ThrowsAsync<BusinessException>(() => service.UpdateAsync(lineId, route));
        route.Routes = [new() { DlvRouteId = 11, Price = 30 }, new() { DlvRouteId = 11, Price = 20.125m }];
        await Assert.ThrowsAsync<BusinessException>(() => service.UpdateAsync(lineId, route));
        route.Routes[1].CityStationId = 22;
        await Assert.ThrowsAsync<BusinessException>(() => service.UpdateAsync(lineId, route));
        Assert.Equal(2, (await service.GetAsync(lineId))!.Tiers.Count);
        route.Routes[1].CityStationId = 21;
        await service.UpdateAsync(lineId, route);
        var routed = (await service.GetAsync(lineId))!;
        Assert.Empty(routed.Tiers);
        Assert.Equal(0, routed.Price);
        Assert.Equal(20.125m, routed.Routes.Single(x => x.CityStationId == 21).Price);
        Assert.Equal(30m, routed.Routes.Single(x => x.CityStationId == 0).Price);
        var actual = Update(31, "票");
        actual.RecMethod = 1;
        await service.UpdateAsync(lineId, actual);
        var read = (await service.GetAsync(lineId))!;
        Assert.Equal(1, read.PriceMode);
        Assert.Equal(0, read.Price);
        Assert.Empty(read.Tiers);
        Assert.False(await db.Orm.Select<LinkWin.Ent.Bzss.FinsCg.BjTplItem4Dlv>().AnyAsync(x => !x.IsDeleted));
        var delivery = Line(31);
        delivery.PriceMode = 4;
        delivery.Routes = route.Routes;
        var deliveryId = await service.CreateAsync(delivery);
        Assert.Equal(2, (await items.PageAsync(1, 20, null, id)).items.Single(x => x.Id == deliveryId).Routes.Count);
        await service.DeleteAsync(deliveryId);
        Assert.False(await db.Orm.Select<LinkWin.Ent.Bzss.FinsCg.BjTplItem4Dlv>().AnyAsync(x => !x.IsDeleted));
        var tiered = Line(31);
        tiered.PriceMode = 3;
        tiered.Tiers = step.Tiers;
        var created = await service.CreateAsync(tiered);
        Assert.Equal(2, (await items.PageAsync(1, 20, null, id)).items.Single(x => x.Id == created).Tiers.Count);
        await service.DeleteAsync(created);
        Assert.False(await db.Orm.Select<LinkWin.Ent.Bzss.FinsCg.BjTplItem3Qty>().AnyAsync(x => !x.IsDeleted));
        Assert.Equal(2, (await items.PageAsync(1, 20, null, id)).total);
    }
}
