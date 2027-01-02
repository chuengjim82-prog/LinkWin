using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.IntegrationTests;

public class Serv4ItemCostTests
{
    [SqlFact]
    public async Task GeneralCostsAreScopedToKindAndDoNotReplaceServiceCosts()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        await db.Sql("""
            CREATE TABLE dbo.tb_Base_Serv1Kind(Id int PRIMARY KEY, IsDeleted bit);
            INSERT dbo.tb_Base_Serv1Kind VALUES (1,0),(2,0);
            CREATE TABLE dbo.tb_Base_Serv4Item(Id int PRIMARY KEY, ServKindId int, Code varchar(20),
                NameLtId int, SortIndex int, IsDeleted bit);
            INSERT dbo.tb_Base_Serv4Item VALUES (10,1,'SEA',1,1,0);
            CREATE TABLE dbo.tb_Base_Serv6Status(Id int PRIMARY KEY, NameLtId int, Statuss varchar(50),
                ServKindId int, ServItemId int, StatusLevel tinyint, IsActived bit, IsDeleted bit);
            INSERT dbo.tb_Base_Serv6Status VALUES (1,11,'Global',0,0,2,1,0),(2,12,'Sea',1,0,2,1,0),
                (3,13,'Sea.Specific',1,10,2,1,0),(4,14,'Air',2,0,2,1,0),(5,15,'Disabled',1,0,2,0,0),
                (6,16,'Deleted',1,0,2,1,1),(7,17,'Management',1,0,1,1,0);
            CREATE TABLE dbo.tb_Finis_FeeUnit(Id int PRIMARY KEY, NameLtId int, IsDeleted bit);
            CREATE TABLE dbo.tb_Finis_FeeItem(Id int PRIMARY KEY, NameLtId int, FeeUnitId int,
                SuppType varchar(20), IsReimb bit, IsSale bit, IsBuy bit, IsDeleted bit);
            INSERT dbo.tb_Finis_FeeItem VALUES (31,2,NULL,NULL,0,1,0,0),(32,3,NULL,NULL,0,0,1,0);
            CREATE TABLE dbo.vw_Finis_FeeItemX(ServKindId int, ServItemId int, FeeItemId int, IsDeleted bit, SortIndex tinyint);
            INSERT dbo.vw_Finis_FeeItemX VALUES (1,10,31,0,27),(1,0,31,0,8),(2,0,31,0,2),(2,0,32,0,3),(1,10,32,0,4);
            CREATE TABLE dbo.tb_Base_Serv4ItemCost(
                Id int IDENTITY PRIMARY KEY, ServItemId int NOT NULL, FeeItemId int NOT NULL,
                SortIndex int, PayType int, IsNecessary bit NOT NULL, Remark varchar(255), IsDeleted bit,
                CreatorId int, CreatorNic varchar(50), CreateTime datetime, UpdaterId int,
                UpdaterNic varchar(50), UpdateTime datetime, DeleterId int, DeleterNic varchar(50), DeleteTime datetime);
            INSERT dbo.tb_Base_Serv4ItemCost(ServItemId,FeeItemId,SortIndex,PayType,IsNecessary,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES(10,31,1,1,1,0,1,'test',GETUTCDATE());
            """);
        var migration = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Sql", "Serv4ItemCostKind.sql"))
            .Replace("DB_NAME() <> 'LinkWinBzss'", "DB_NAME() NOT LIKE 'LinkWinTests[_]%'");
        await db.Sql(migration);
        await db.Sql("""
            IF COL_LENGTH('dbo.tb_Base_Serv4ItemCost','IsNecessary') IS NOT NULL
                OR COL_LENGTH('dbo.vw_Base_Serv4ItemCost','IsNecessary') IS NOT NULL
                THROW 51506, 'Legacy cost field still present', 1;
            ALTER TABLE dbo.tb_Base_Serv4Item ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS;
            ALTER TABLE dbo.tb_Base_Serv6Status ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS;
            ALTER TABLE dbo.tb_Finis_FeeItem ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS;
            ALTER TABLE dbo.tb_Finis_FeeUnit ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS;
            """);
        await db.Sql("""
            UPDATE dbo.tb_Base_Serv6Status SET NameLtCn=N'测试状态' WHERE NameLtId=13;
            """);
        var copies = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Sql", "NameLtCnViews.sql"))
            .Replace("DB_NAME()<>'LinkWinBzss'", "DB_NAME() NOT LIKE 'LinkWinTests[_]%'")
            .Replace("FROM @views ORDER BY Seq", "FROM @views WHERE V='vw_Base_Serv4ItemCost' ORDER BY Seq");
        await db.Sql("BEGIN TRANSACTION;\n" + copies + "\nCOMMIT;");
        await db.Sql("""
            IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID('dbo.tb_Base_Serv4ItemCost'))
                THROW 51503, 'Service costs must use logical references', 1;
            """);
        var repo = new Serv4ItemCostRepository(db.Orm, db.User);
        var view = new Serv4ItemCostViewRepository(db.Orm, db.User);
        var service = new Serv4ItemCostService(repo);
        Assert.Equal(1, (await service.GetAsync(1))?.ServKindId);
        Assert.True((await service.GetAsync(1))!.IsRequired);
        Assert.True((await view.GetAsync(1))!.IsRequired);
        Assert.Null((await view.GetAsync(1))!.ServStatusId);
        foreach (var invalidStatus in new[] { 0, 3, 4, 5, 6, 7, 999 })
            await Assert.ThrowsAsync<BusinessException>(() => repo.InsertBatchAsync(1, 0, 2, [31], invalidStatus));
        var sea = new Serv4ItemCostBatchCreateDto
        {
            ServKindId = 1, ServItemId = 0, FeeItemIds = [31], PayType = 2, ServStatusId = 2
        };
        var id = Assert.Single(await service.CreateBatchAsync(sea));
        Assert.Equal(8, (await service.GetAsync(id))!.SortIndex);
        Assert.False((await service.GetAsync(id))!.IsRequired);
        await Assert.ThrowsAsync<BusinessException>(() => service.CreateBatchAsync(sea));
        await Assert.ThrowsAsync<BusinessException>(() => repo.InsertBatchAsync(2, 10, 1, [31]));
        await Assert.ThrowsAsync<BusinessException>(() => repo.InsertBatchAsync(1, 0, 1, [32]));
        Assert.Equal("Sea", (await view.GetAsync(id))!.ServStatusCode);
        await Assert.ThrowsAsync<BusinessException>(() => service.CreateAsync(new()
            { ServKindId = 2, ServItemId = 0, FeeItemId = 31, PayType = 1, ServStatusId = 2 }));
        var air = await service.CreateAsync(new()
            { ServKindId = 2, ServItemId = 0, FeeItemId = 31, PayType = 1, ServStatusId = 1, IsRequired = true });
        Assert.True((await view.GetAsync(air))!.IsRequired);
        Assert.Equal(1, (await service.GetAsync(air))!.ServStatusId);
        await service.UpdateAsync(1, new()
            { ServKindId = 1, ServItemId = 10, FeeItemId = 31, PayType = 1, ServStatusId = 3 });
        await Assert.ThrowsAsync<BusinessException>(() => service.UpdateAsync(1, new()
            { ServKindId = 1, ServItemId = 10, FeeItemId = 31, PayType = 1, ServStatusId = 4 }));
        Assert.Equal(13, (await view.GetAsync(1))!.ServStatusNameLtId);
        Assert.Equal("测试状态", (await view.GetAsync(1))!.ServStatusNameLtCn);
        var statuses = new Serv6StatusRepository(db.Orm, db.User);
        using (var unit = db.Orm.CreateUnitOfWork())
        {
            var tx = unit.GetOrBeginTransaction();
            await Assert.ThrowsAsync<BusinessException>(() => statuses.EnsureNoTemplateAsync(2, tx));
        }
        await service.UpdateAsync(id, new() { ServKindId = 1, ServItemId = 0, FeeItemId = 31, PayType = 3, IsRequired = true });
        await db.Sql(migration);
        var all = await view.PageAsync(1, 1, null, 1, null);
        Assert.Equal(2, all.total);
        Assert.Single(all.items);
        Assert.Equal(1, Assert.Single((await view.PageAsync(1, 20, null, 1, 10)).items).Id);
        var general = Assert.Single((await view.PageAsync(1, 20, null, 1, 0)).items);
        Assert.Equal(id, general.Id);
        Assert.Equal(3, general.PayType);
        Assert.True(general.IsRequired);
        Assert.Null(general.ServStatusId);
        Assert.Null(general.ServStatusNameLtId);
        Assert.Equal(air, Assert.Single((await repo.PageAsync(1, 20, null, 2, 0)).items).Id);
        await service.DeleteAsync(1);
        var batch = await service.CreateBatchAsync(new()
        {
            ServKindId = 1, ServItemId = 10, FeeItemIds = [31, 32], PayType = 1, ServStatusId = 2
        });
        Assert.Equal(2, batch.Length);
        var assigned = (await view.PageAsync(1, 20, null, 1, 10)).items;
        Assert.Equal(2, assigned.Count);
        Assert.Equal((32, 4), (assigned[0].FeeItemId, assigned[0].SortIndex));
        Assert.Equal((31, 27), (assigned[1].FeeItemId, assigned[1].SortIndex));
        Assert.All(assigned, row => Assert.Equal(2, row.ServStatusId));
    }
}
