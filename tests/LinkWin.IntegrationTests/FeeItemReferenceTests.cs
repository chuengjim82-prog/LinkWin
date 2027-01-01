using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class FeeItemReferenceTests
{
    private sealed class Fees(TestDatabase db) : FeeItemRepository(db.Orm, db.User)
    {
        public Task CheckAsync(int id, DbTransaction tx) => ValidateDeleteAsync(new FeeItem { Id = id }, tx);
    }

    [SqlFact]
    public async Task DuplicateCheckCoversAllSubtypesAndServicesWithinTheKind()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        db.Orm.CodeFirst.SyncStructure(typeof(FeeItemX));
        var links = new FeeItemXRepository(db.Orm, db.User);
        var id = checked((int)await db.Orm.Insert(new FeeItemX
            { ServKindId = 1, IsCommon = false, ServItemId = 21, FeeItemId = 31 }).ExecuteIdentityAsync());
        using var unit = db.Orm.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        Assert.True(await links.ExistsAsync(1, [32, 31], 0, tx));
        Assert.False(await links.ExistsAsync(1, [31], id, tx));
        Assert.False(await links.ExistsAsync(2, [31], 0, tx));
        await db.Orm.Ado.ExecuteNonQueryAsync(tx, "UPDATE dbo.tb_Finis_FeeItemX SET IsDeleted=1");
        Assert.False(await links.ExistsAsync(1, [31], 0, tx));
    }

    [SqlFact]
    public async Task DeletedFeesAreHiddenAndLiveReferencesBlockDeletion()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        db.Orm.CodeFirst.SyncStructure(typeof(FeeItemX));
        await db.Sql("""
            CREATE TABLE dbo.tb_Finis_FeeItem(Id int PRIMARY KEY, IsDeleted bit, IsActived bit);
            INSERT dbo.tb_Finis_FeeItem VALUES (31,1,1),(32,0,0);
            CREATE TABLE dbo.tb_Base_Serv4ItemCost(FeeItemId int, IsDeleted bit);
            CREATE TABLE dbo.tb_FinsCg_BjItem(FeeItemId int, IsDeleted bit);
            CREATE TABLE dbo.tb_FinsCg_BjTplItem(FeeItemId int, IsDeleted bit);
            CREATE TABLE dbo.tb_FinsXs_BjItem(FeeItemId int, IsDeleted bit);
            CREATE TABLE dbo.tb_FinsXs_BjTplItem(FeeItemId int, IsDeleted bit);
            CREATE TABLE dbo.tb_Order_ServiceCost(FeeItemId int, IsDeleted bit);
            """);
        await db.Sql("""
            CREATE VIEW dbo.vw_Finis_FeeItemX AS
            SELECT x.*, NULL ServKindCode, NULL ServKindNameLtId, NULL ServKindNameLtCn, NULL ServKindIndex,
                NULL ServItemCode, NULL ServItemNameLtId, NULL ServItemNameLtCn, NULL ServItemIndex,
                NULL FeeItemNameLtId, NULL FeeItemNameLtCn, NULL FeeItemIndex, NULL FeeUnitId, NULL FeeUnitNameLtId, NULL FeeUnitNameLtCn,
                NULL FeeUnitIndex, NULL SuppType, NULL IsReimb, NULL IsSale, NULL IsBuy, NULL FeeItemIsActived
            FROM dbo.tb_Finis_FeeItemX x
            """);
        var deleted = await db.Orm.Insert(new FeeItemX { FeeItemId = 31 }).ExecuteIdentityAsync();
        await db.Orm.Insert(new FeeItemX { FeeItemId = 32 }).ExecuteAffrowsAsync();
        var links = new FeeItemXRepository(db.Orm, db.User);
        var view = new FeeItemXViewRepository(db.Orm, db.User);
        Assert.Null(await links.GetAsync((int)deleted));
        Assert.Null(await view.GetAsync((int)deleted));
        Assert.Equal(1, (await links.PageAsync(1, 1, null, null, null)).total);
        var page = await view.PageAsync(1, 1, null, null, null);
        Assert.Equal(1, page.total);
        Assert.Equal(32, Assert.Single(page.items).FeeItemId);

        var fees = new Fees(db);
        using var unit = db.Orm.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        await Assert.ThrowsAsync<BusinessException>(() => fees.CheckAsync(32, tx));
        await db.Orm.Ado.ExecuteNonQueryAsync(tx, "UPDATE dbo.tb_Finis_FeeItemX SET IsDeleted=1");
        await fees.CheckAsync(32, tx);
        foreach (var table in new[] { "Base_Serv4ItemCost", "FinsCg_BjItem", "FinsCg_BjTplItem",
            "FinsXs_BjItem", "FinsXs_BjTplItem", "Order_ServiceCost" })
        {
            await db.Orm.Ado.ExecuteNonQueryAsync(tx, $"INSERT dbo.tb_{table} VALUES (32,0)");
            await Assert.ThrowsAsync<BusinessException>(() => fees.CheckAsync(32, tx));
            await db.Orm.Ado.ExecuteNonQueryAsync(tx, $"UPDATE dbo.tb_{table} SET IsDeleted=1");
            await fees.CheckAsync(32, tx);
        }
    }
}
