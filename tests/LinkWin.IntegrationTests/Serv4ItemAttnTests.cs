using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using Microsoft.Data.SqlClient;

namespace LinkWin.IntegrationTests;

public class Serv4ItemAttnTests
{
    private static string IdMigration => File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Sql", "Serv4ItemAttnIds.sql"))
        .Replace("DB_NAME() <> 'LinkWinBzss'", "DB_NAME() NOT LIKE 'LinkWinTests[_]%'");

    [SqlFact]
    public async Task IdMigrationRejectsOutOfRangeServiceWithoutChangingSchema()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        await db.Sql("""
            CREATE TABLE dbo.tb_Base_Serv4ItemAttn(Id bigint IDENTITY PRIMARY KEY, ServItemId bigint NOT NULL);
            INSERT dbo.tb_Base_Serv4ItemAttn(ServItemId) VALUES (2147483648);
            """);
        var error = await Assert.ThrowsAsync<SqlException>(() => db.Sql(IdMigration));
        Assert.Equal(51532, error.Number);
        await db.Sql("""
            IF COL_LENGTH('dbo.tb_Base_Serv4ItemAttn','Id') <> 8 OR COL_LENGTH('dbo.tb_Base_Serv4ItemAttn','ServItemId') <> 8
                OR NOT EXISTS (SELECT 1 FROM dbo.tb_Base_Serv4ItemAttn WHERE Id=1 AND ServItemId=2147483648)
                THROW 51535, 'Original attachment not preserved', 1;
            """);
    }

    [SqlFact]
    public async Task MigrationAndAttachmentScopeRespectKindServiceAndStage()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        await db.Sql("""
            CREATE TABLE dbo.tb_Base_Serv1Kind(Id int PRIMARY KEY, IsDeleted bit);
            INSERT dbo.tb_Base_Serv1Kind VALUES (1,0),(2,0);
            CREATE TABLE dbo.tb_Base_Serv4Item(Id int PRIMARY KEY, ServKindId int, IsDeleted bit);
            INSERT dbo.tb_Base_Serv4Item VALUES (10,1,0),(11,1,0),(12,2,0);
            CREATE TABLE dbo.tb_Base_Serv4ItemCost(ServStatusId int, IsDeleted bit);
            CREATE TABLE dbo.tb_Base_Serv6Status(Id int PRIMARY KEY, NameLtId int, Statuss varchar(50),
                ServKindId int, ServItemId int, StatusLevel tinyint, IsActived bit, IsDeleted bit);
            INSERT dbo.tb_Base_Serv6Status VALUES (1,11,'Global',0,0,2,1,0),(2,12,'Sea',1,0,2,1,0),
                (3,13,'Sea.Check',1,10,2,1,0),(4,14,'Air',2,0,2,1,0),(5,15,'Disabled',1,0,2,0,0),
                (6,16,'Deleted',1,0,2,1,1),(7,17,'Management',1,0,1,1,0);
            ALTER TABLE dbo.tb_Base_Serv6Status ADD ServTypeId int NOT NULL DEFAULT 0, IsFinished bit NOT NULL DEFAULT 0;
            CREATE TABLE dbo.tb_Base_Serv2Type(Id int PRIMARY KEY, ServKindId int, IsDeleted bit, IsActived bit);
            INSERT dbo.tb_Base_Serv2Type VALUES(7,1,0,1),(8,2,0,1);
            CREATE TABLE dbo.tb_Order_ServiceAttn(OrderId int,ServItemAttnId int,AttnType varchar(50),IsDeleted bit);
            INSERT dbo.tb_Order_ServiceAttn VALUES(10,1,'BL',0);
            CREATE TABLE dbo.tb_Base_Serv4ItemAttn(
                Id bigint IDENTITY PRIMARY KEY, ServItemId bigint NOT NULL, AttnType varchar(100), NameLtId int,
                FileType varchar(50), SortIndex int, IsNeedful bit, NeAudit bit, NeExtract bit, OcrAction varchar(64),
                Remark varchar(255), IsDeleted bit, CreatorId bigint, CreatorNic varchar(50), CreateTime datetime,
                UpdaterId bigint, UpdaterNic varchar(50), UpdateTime datetime, DeleterId bigint,
                DeleterNic varchar(50), DeleteTime datetime);
            CREATE INDEX IX_tb_Base_Serv4ItemAttn_ServItemId ON dbo.tb_Base_Serv4ItemAttn(ServItemId);
            INSERT dbo.tb_Base_Serv4ItemAttn(ServItemId,AttnType,FileType,NameLtId,SortIndex,IsNeedful,
                NeAudit,NeExtract,OcrAction,IsDeleted,CreatorId,CreatorNic)
                VALUES (10,'BL','File',91,1,1,1,1,'Bill',0,1,'test');
            UPDATE dbo.tb_Base_Serv4ItemAttn SET CreateTime=GETUTCDATE();
            """);
        var migration = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Sql", "Serv4ItemAttnKind.sql"))
            .Replace("DB_NAME() <> 'LinkWinBzss'", "DB_NAME() NOT LIKE 'LinkWinTests[_]%'");
        await db.Sql(migration);
        await db.Sql(IdMigration);
        await db.Sql(IdMigration);
        await db.Sql("""
            IF COL_LENGTH('dbo.tb_Base_Serv4ItemAttn','Id') <> 4 OR COL_LENGTH('dbo.tb_Base_Serv4ItemAttn','ServItemId') <> 4
                OR (SELECT COUNT(*) FROM sys.indexes i JOIN sys.index_columns c
                    ON c.object_id=i.object_id AND c.index_id=i.index_id
                    WHERE i.object_id=OBJECT_ID('dbo.tb_Base_Serv4ItemAttn') AND COL_NAME(c.object_id,c.column_id)='ServItemId'
                    AND (i.name='IX_tb_Base_Serv4ItemAttn_Scope' AND c.key_ordinal=3
                        OR i.name='IX_tb_Base_Serv4ItemAttn_ServItemId' AND c.key_ordinal=1)) <> 2
                THROW 51536, 'Unexpected attachment schema', 1;
            """);
        var split = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Sql", "Serv5Attn.sql"))
            .Replace("DB_NAME() <> 'LinkWinBzss'", "DB_NAME() NOT LIKE 'LinkWinTests[_]%'");
        await db.Sql(split);
        await db.Sql(split);
        await db.Sql("ALTER TABLE dbo.tb_Base_Serv5Attn ADD NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NULL;");
        await db.Sql("""
            IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID('dbo.tb_Base_Serv4ItemAttn'))
                THROW 51658, 'Attachment rules must use logical references', 1;
            IF NOT EXISTS (SELECT 1 FROM dbo.tb_Order_ServiceAttn WHERE OrderId=10 AND ServAttnId=1 AND ServStatusId IS NULL AND IsApplicable=1)
                THROW 51657, 'Order snapshot missing', 1;
            INSERT dbo.tb_Base_Serv5Attn(ServKindId,AttnType,NameLtId,FileType,SortIndex,NeExtract,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES (0,'Proof',92,'File',2,0,0,1,'test',GETUTCDATE());
            """);
        var repo = new Serv4ItemAttnRepository(db.Orm, db.User);
        var statuses = new Serv6StatusRepository(db.Orm, db.User);
        var row = (await repo.GetAsync(1))!;
        Assert.Equal(1, row.ServKindId);
        Assert.Null(row.ServStatusId);
        Assert.Equal(0, row.ServTypeId);
        var definition = Assert.Single(await repo.GetDefinitionsAsync([row.ServAttnId], default));
        Assert.Equal(91, definition.NameLtId);
        Assert.Equal("Bill", definition.OcrAction);

        async Task Save(Serv4ItemAttn item)
        {
            using var unit = db.Orm.CreateUnitOfWork();
            await repo.PersistAsync(item, unit.GetOrBeginTransaction());
            unit.Commit();
        }

        row.ServStatusId = 3;
        await Save(row);
        await db.Sql(migration);
        Assert.Equal(3, (await repo.GetAsync(1))!.ServStatusId);
        Assert.Equal("Sea.Check", Assert.Single(await repo.GetStatusesAsync([3], default)).Statuss);
        using (var unit = db.Orm.CreateUnitOfWork())
        {
            var tx = unit.GetOrBeginTransaction();
            await Assert.ThrowsAsync<BusinessException>(() => statuses.EnsureNoTemplateAsync(3, tx));
        }
        row.ServStatusId = null;
        await Save(row);
        Assert.Null((await repo.GetAsync(1))!.ServStatusId);

        var general = new Serv4ItemAttn { ServKindId = 1, ServItemId = 0, ServAttnId = 2 };
        foreach (var invalid in new[] { 0, 3, 4, 5, 6, 7, 999 })
        {
            general.ServStatusId = invalid;
            await Assert.ThrowsAsync<BusinessException>(() => Save(general));
        }
        general.ServStatusId = 2;
        await Save(general);
        Assert.Equal(2, general.Id);
        await Save(new() { ServKindId = 2, ServItemId = 0, ServStatusId = 1, ServAttnId = 2 });
        await Assert.ThrowsAsync<BusinessException>(() => Save(new() { ServKindId = 2, ServItemId = 10 }));
        await Assert.ThrowsAsync<BusinessException>(() => Save(new() { ServKindId = 1, ServItemId = 11, ServStatusId = 3 }));
        Assert.Equal(2, (await repo.PageAsync(1, 20, null, 1, null)).total);
        Assert.Equal(general.Id, Assert.Single((await repo.PageAsync(1, 20, null, 1, 0)).items).Id);
        Assert.Equal(row.Id, Assert.Single((await repo.PageAsync(1, 20, null, 1, 10)).items).Id);
        Assert.Equal(2, Assert.Single((await repo.PageAsync(1, 20, null, 2, 0)).items).ServAttnId);
        await Assert.ThrowsAsync<BusinessException>(() => Save(new() { ServKindId=1, ServAttnId=2, ServTypeId=8 }));
        await Assert.ThrowsAsync<BusinessException>(() => Save(new() { ServKindId=2, ServAttnId=1 }));
        await Assert.ThrowsAsync<BusinessException>(() => Save(new() { ServKindId=1, ServAttnId=2, ServStatusId=2 }));
        await Save(new() { ServKindId=1, ServAttnId=2, ServTypeId=7 });
        await db.Sql("UPDATE dbo.tb_Base_Serv6Status SET ServTypeId=7 WHERE Id=3");
        row.ServStatusId = 3;
        await Assert.ThrowsAsync<BusinessException>(() => Save(row));
        Assert.Equal(2, (await repo.PageAsync(1, 1, null, 1, null, 0)).total);
        var specific = Assert.Single((await repo.PageAsync(1, 20, null, 1, 0, 7)).items);
        Assert.Equal(7, specific.ServTypeId);
        Assert.Empty((await repo.PageAsync(1, 20, null, 1, 10, 7)).items);
        row.ServTypeId = 7;
        await Save(row);
        await db.Sql("UPDATE dbo.tb_Base_Serv6Status SET IsFinished=1 WHERE Id=3");
        await Assert.ThrowsAsync<BusinessException>(() => Save(row));
    }
}
