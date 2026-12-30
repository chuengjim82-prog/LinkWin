using Microsoft.Data.SqlClient;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Core.Dtos;

namespace LinkWin.IntegrationTests;

public class OrderStatusMigrationTests
{
    [SqlFact]
    public async Task PreservesLegacyValuesAndMapsOrderAndContainerDefinitionsIndependently()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync();
        var database = new SqlConnectionStringBuilder(db.Config["Db:Bzss"]).InitialCatalog;
        Assert.StartsWith("LinkWinTests_", database);
        await db.Sql("""
            ALTER TABLE dbo.tb_Order_BaseInfo DROP COLUMN Status1Id,Status2Id;
            ALTER TABLE dbo.tb_OdrHy_Container DROP COLUMN Status2Id;
            EXEC sp_rename 'dbo.tb_Order_BaseInfo.Status1i','Statusi','COLUMN';
            EXEC sp_rename 'dbo.tb_Order_BaseInfo.Status2i','Status1','COLUMN';
            EXEC sp_rename 'dbo.tb_OdrHy_Container.Status2i','Statusi','COLUMN';
            EXEC sp_rename 'dbo.tb_OdrHy_Container.IX_tb_OdrHy_Container_Status2i_OrderId','IX_tb_OdrHy_Container_Statusi_OrderId','INDEX';
            GO
            INSERT dbo.tb_Base_Serv6Status (Id,ServKindId,ServTypeId,StatusLevel,ParentId,ObjectType,Statusi,Statuss,IsDeleted)
            VALUES (104,1,0,1,0,1,4,'Executing',0),(140,1,0,2,104,2,40,'Clearing',0),
                   (141,1,0,2,104,2,41,'Inspect',0),(241,2,0,2,104,2,41,'Other',0);
            INSERT dbo.tb_Order_BaseInfo (OrderNo,ServKindId,ServTypeId,Statusi,Status1,IsDeleted)
            VALUES ('OLD',1,1,40,0,0),('CURRENT',1,1,4,40,0);
            INSERT dbo.tb_OdrHy_Container (OrderId,ContainerNo,Statusi,CreatorId,CreatorNic)
            SELECT Id,OrderNo,IIF(OrderNo='OLD',0,41),1,'test' FROM dbo.tb_Order_BaseInfo;
            """);

        static string Read(string name) => File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Sql", name));
        var migration = Read("OrderStatusIds.sql").Replace(":ON ERROR EXIT", "")
            .Replace("DB_NAME() <> N'LinkWinBzss'", $"DB_NAME() <> N'{database}'")
            .Replace(":r doc/sql/vw_Order_BaseInfoHy.sql", Read("vw_Order_BaseInfoHy.sql"));
        await db.Sql(migration);
        await db.Sql(migration);
        await db.Sql("""
            IF NOT EXISTS (SELECT 1 FROM dbo.vw_Order_BaseInfoHy WHERE OrderNo='OLD'
                AND Status1i=40 AND Status2i=0 AND Status1Id IS NULL AND Status2Id IS NULL)
                THROW 51000,'Legacy order changed',1;
            IF NOT EXISTS (SELECT 1 FROM dbo.vw_Order_BaseInfoHy WHERE OrderNo='CURRENT'
                AND Status1i=4 AND Status2i=40 AND Status1Id=104 AND Status2Id=140)
                THROW 51000,'Header mapping failed',1;
            IF NOT EXISTS (SELECT 1 FROM dbo.tb_OdrHy_Container WHERE Status2i=41 AND Status2Id=141)
                OR NOT EXISTS (SELECT 1 FROM dbo.tb_OdrHy_Container WHERE Status2i=0 AND Status2Id IS NULL)
                THROW 51000,'Container mapping failed',1;
            """);
        var repo = new Serv6StatusRepository(db.Orm, db.User);
        await using var conn = new SqlConnection(db.Config["Db:Bzss"]);
        await conn.OpenAsync();
        await using var tx = await conn.BeginTransactionAsync();
        foreach (var id in new[] { 140, 141 })
            await Assert.ThrowsAsync<BusinessException>(() => repo.EnsureEmptyAsync(new Serv6Status { Id = id }, tx));
        await repo.EnsureEmptyAsync(new Serv6Status { Id = 241 }, tx);
    }
}
