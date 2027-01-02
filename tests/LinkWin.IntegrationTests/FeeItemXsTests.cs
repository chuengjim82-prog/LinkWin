using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Serv.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class FeeItemXsTests
{
    [SqlFact]
    public async Task MigratesOnceAndMaintainsSubtypeScopeWithoutDuplicatingFees()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        db.Orm.CodeFirst.SyncStructure(typeof(Serv1Kind), typeof(Serv2Type), typeof(Serv4Item), typeof(FeeItem));
        var kind = (int)await db.Orm.Insert(new Serv1Kind { Code = "HY", IsActived = true }).ExecuteIdentityAsync();
        async Task<int> AddType(string code, int parent, bool active = true) =>
            (int)await db.Orm.Insert(new Serv2Type { Code = code, ServKindId = parent, IsActived = active }).ExecuteIdentityAsync();
        var first = await AddType("JZX", kind);
        var second = await AddType("SZC", kind);
        var other = await AddType("KY", kind + 1);
        var disabled = await AddType("OLD", kind, false);
        var fees = new int[4];
        for (int i = 0; i < fees.Length; i++)
            fees[i] = (int)await db.Orm.Insert(new FeeItem { IsActived = true, SortIndex = i * 20 }).ExecuteIdentityAsync();
        await db.Sql($"""
            CREATE TABLE dbo.tb_Finis_FeeItemX(Id int IDENTITY PRIMARY KEY, ServKindId int, ServTypeId int NOT NULL,
                ServItemId bigint, FeeItemId int, SortIndex tinyint, Remark nvarchar(255), IsDeleted bit,
                CreatorId int, CreatorNic nvarchar(50), CreateTime datetime, UpdaterId int, UpdaterNic nvarchar(50),
                UpdateTime datetime, DeleterId int, DeleterNic nvarchar(50), DeleteTime datetime);
            CREATE TABLE dbo.vw_Finis_FeeItem(Id int PRIMARY KEY, NameLtId int, NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS, SortIndex int,
                FeeUnitId int, FeeUnitNameLtId int, FeeUnitNameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS, FeeUnitIndex int,
                SuppType varchar(50), IsReimb bit, IsSale bit, IsBuy bit, IsActived bit);
            INSERT dbo.tb_Finis_FeeItemX(ServKindId,ServTypeId,ServItemId,FeeItemId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES ({kind},0,0,{fees[0]},0,0,1,'test',GETUTCDATE()),({kind},{first},0,{fees[1]},0,0,1,'test',GETUTCDATE()),
                ({kind},{first},0,{fees[0]},0,1,1,'test',GETUTCDATE());
            """);
        var commonId = await db.Orm.Ado.QuerySingleAsync<int>("SELECT Id FROM dbo.tb_Finis_FeeItemX WHERE IsDeleted=0 AND ServTypeId=0");
        var scopedId = await db.Orm.Ado.QuerySingleAsync<int>("SELECT Id FROM dbo.tb_Finis_FeeItemX WHERE IsDeleted=0 AND ServTypeId>0");
        var deletedId = await db.Orm.Ado.QuerySingleAsync<int>("SELECT Id FROM dbo.tb_Finis_FeeItemX WHERE IsDeleted=1");
        static string Sql(string file) => File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Sql", file));
        var migration = Sql("FeeItemXs.sql").Replace(":ON ERROR EXIT", "")
            .Replace(":r FeeItemXsAudit.sql", Sql("FeeItemXsAudit.sql"))
            .Replace(":r vw_Finis_FeeItemX.sql", Sql("vw_Finis_FeeItemX.sql"))
            .Replace("DB_NAME()<>'LinkWinBzss'", "DB_NAME() NOT LIKE 'LinkWinTests[_]%'");
        await db.Sql(migration);
        await db.Sql(migration);
        var links = new FeeItemXRepository(db.Orm, db.User);
        var service = new FeeItemXService(links);
        var view = new FeeItemXViewRepository(db.Orm, db.User);
        Assert.True((await service.GetAsync(commonId))!.IsCommon);
        Assert.Equal(new[] { first }, (await service.GetAsync(scopedId))!.ServTypeIds);
        Assert.Empty(await links.TypeIdsAsync([deletedId]));
        var historical = await db.Orm.Select<FeeItemXs>().Where(x => x.FeeItemXId == deletedId).FirstAsync();
        Assert.True(historical.IsDeleted);
        Assert.Equal(first, historical.ServTypeId);
        Assert.Equal("test", historical.CreatorNic);
        Assert.Equal(1, (await view.PageAsync(1, 20, null, kind, second)).total);
        foreach (var invalid in new int[][] { [], [0], [first, first], [other], [disabled] })
            await Assert.ThrowsAsync<BusinessException>(() => service.CreateBatchAsync(new()
                { ServKindId = kind, IsCommon = false, ServTypeIds = invalid, FeeItemIds = fees[2..] }));
        await Assert.ThrowsAsync<BusinessException>(() => service.CreateAsync(new()
            { ServKindId = kind, IsCommon = true, ServTypeIds = [first], FeeItemId = fees[2] }));
        // 模拟子表写入失败，验证同批的主表行也会回滚。
        await db.Sql($"ALTER TABLE dbo.tb_Finis_FeeItemXs ADD CONSTRAINT CK_TestSubtype CHECK (ServTypeId <> {second})");
        var error = await Record.ExceptionAsync(() => service.CreateBatchAsync(new()
            { ServKindId = kind, IsCommon = false, ServTypeIds = [first, second], FeeItemIds = fees[2..] }));
        Assert.Contains("CK_TestSubtype", error?.ToString() ?? "");
        Assert.Equal(2, (await links.PageAsync(1, 20, null, kind, null)).total);
        await db.Sql("ALTER TABLE dbo.tb_Finis_FeeItemXs DROP CONSTRAINT CK_TestSubtype");
        var ids = await service.CreateBatchAsync(new()
            { ServKindId = kind, IsCommon = false, ServTypeIds = [second, first], FeeItemIds = [fees[3], fees[2]] });
        Assert.Equal(2, ids.Length);
        Assert.Equal((byte)60, (await service.GetAsync(ids[0]))!.SortIndex);
        Assert.Equal((byte)40, (await service.GetAsync(ids[1]))!.SortIndex);
        foreach (var id in ids)
            Assert.Equal(new[] { first, second }, (await service.GetAsync(id))!.ServTypeIds);
        Assert.Equal(4, (await view.PageAsync(1, 20, null, kind, null)).total);
        Assert.Equal(3, (await links.PageAsync(1, 20, null, kind, second)).total);
        var changes = new List<AuditChanges.Change>();
        var sink = AuditChanges.Sink;
        AuditChanges.Sink = changes.Add;
        try
        {
            await service.UpdateAsync(scopedId, new() { ServKindId = kind, IsCommon = false, ServTypeIds = [second], FeeItemId = fees[1] });
        }
        finally { AuditChanges.Sink = sink; }
        Assert.Contains(changes, c => c.Table == "tb_Finis_FeeItemXs" && c.Kind == "SoftDelete");
        Assert.Contains(changes, c => c.Table == "tb_Finis_FeeItemXs" && c.Kind == "Create" && c.Id != "0");
        var removed = await db.Orm.Select<FeeItemXs>().Where(x => x.FeeItemXId == scopedId && x.ServTypeId == first).FirstAsync();
        Assert.True(removed.IsDeleted);
        Assert.Equal(db.User.UserId, removed.DeleterId);
        Assert.Equal(db.User.UserNic, removed.DeleterNic);
        Assert.NotNull(removed.DeleteTime);
        Assert.Equal("test", removed.CreatorNic);
        Assert.Equal(3, (await view.PageAsync(1, 20, null, kind, first)).total);
        Assert.Equal(3, (await links.PageAsync(1, 20, null, kind, first)).total);
        Assert.Equal(new[] { second }, (await service.GetAsync(scopedId))!.ServTypeIds);
        await service.UpdateAsync(scopedId, new() { ServKindId = kind, IsCommon = true, FeeItemId = fees[1] });
        Assert.Empty(await links.TypeIdsAsync([scopedId]));
        Assert.Equal(4, (await view.PageAsync(1, 20, null, kind, first)).total);
        await service.UpdateAsync(scopedId, new() { ServKindId = kind, IsCommon = false, ServTypeIds = [first], FeeItemId = fees[1] });
        var history = await db.Orm.Select<FeeItemXs>().Where(x => x.FeeItemXId == scopedId && x.ServTypeId == first).ToListAsync();
        Assert.Equal(2, history.Count);
        var active = Assert.Single(history, x => !x.IsDeleted);
        Assert.NotEqual(removed.Id, active.Id);
        Assert.Equal(db.User.UserId, active.CreatorId);
        Assert.Equal(db.User.UserNic, active.CreatorNic);
        Assert.True(active.CreateTime > DateTime.MinValue);
        Assert.Null(active.DeleteTime);
        Assert.Equal(new[] { first }, (await service.GetAsync(scopedId))!.ServTypeIds);
        await service.DeleteAsync(scopedId);
        Assert.Empty(await links.TypeIdsAsync([scopedId]));
        var parent = await db.Orm.Select<FeeItemX>().Where(x => x.Id == scopedId).FirstAsync();
        var child = await db.Orm.Select<FeeItemXs>().Where(x => x.Id == active.Id).FirstAsync();
        Assert.True(parent.IsDeleted && child.IsDeleted);
        Assert.NotNull(child.DeleteTime);
        Assert.Equal(parent.DeleteTime, child.DeleteTime);
        Assert.Equal(db.User.UserNic, child.DeleterNic);
        await db.Sql(migration);
        using var unit = db.Orm.CreateUnitOfWork();
        await Assert.ThrowsAsync<BusinessException>(() =>
            new Serv2TypeRepository(db.Orm, db.User).RequireUnusedAsync(first, unit.GetOrBeginTransaction()));
    }
}
