using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class RepositoryTests(TestDatabase db)
{
    [SqlFact]
    public async Task MixedKeysPreserveLargeFileReferences()
    {
        await db.Sql("""
            IF COL_LENGTH('dbo.tb_Base_ConsigneeNo','Id') <> 4
                OR COL_LENGTH('dbo.tb_Base_ConsigneeNo','CreatorId') <> 4
                OR COL_LENGTH('dbo.tb_Base_ConsigneeNo','FormFileId') <> 8
                OR COL_LENGTH('dbo.tb_Order_BaseInfo','Id') <> 8
                OR COL_LENGTH('dbo.tb_Order_BaseInfo','CustomerId') <> 4
                THROW 51000, 'Unexpected key width', 1;
            """);
        var repo = new ConsigneeNoRepository(db.Orm, db.User);
        var row = Authorization("mixed-width");
        row.FormFileId = (long)int.MaxValue + 1;
        var id = await repo.InsertAsync(row);
        Assert.Equal(row.FormFileId, (await repo.GetAsync(id))!.FormFileId);
        Assert.Null(await repo.GetAsync(int.MaxValue));
        await repo.SoftDeleteAsync(id);
    }

    private static ConsigneeNo Authorization(string number, int owner = 1) => new()
    {
        AuthzNo = number, ConsigneeId = owner, CustPortId = 1,
        BegDate = DateTime.UtcNow.Date, EndDate = DateTime.UtcNow.Date.AddDays(7)
    };

    [SqlFact]
    public async Task ConcurrentDeleteWritesOneAuditAndRejectsStaleUpdate()
    {
        var repo = new ConsigneeNoRepository(db.Orm, db.User);
        var id = await repo.InsertAsync(Authorization("original"));
        var row = Assert.IsType<ConsigneeNo>(await repo.GetAsync(id));
        row.AuthzNo = "changed";
        Assert.Equal(1, await repo.UpdateAsync(row));
        var changes = new System.Collections.Concurrent.ConcurrentBag<AuditChanges.Change>();
        var previous = AuditChanges.Sink;
        try
        {
            AuditChanges.Sink = changes.Add;
            var counts = await Task.WhenAll(Enumerable.Range(0, 4).Select(_ => repo.SoftDeleteAsync(id)));
            Assert.Equal(1, counts.Sum());
            row.AuthzNo = "stale";
            var error = await Assert.ThrowsAsync<BusinessException>(() => repo.UpdateAsync(row));
            Assert.Equal(ApiCodes.NotFound, error.Code);
            Assert.Equal("SoftDelete", Assert.Single(changes).Kind);
        }
        finally { AuditChanges.Sink = previous; }
        var saved = await db.Orm.Select<ConsigneeNo>().Where(x => x.Id == id).FirstAsync();
        Assert.True(saved.IsDeleted);
        Assert.Equal("changed", saved.AuthzNo);
        Assert.Equal(db.User.UserId, saved.DeleterId);
        Assert.Null(await repo.GetAsync(id));
    }

    [SqlFact]
    public async Task JoinedSearchRespectsSoftDeleteAndMissingRelations()
    {
        var repo = new ConsigneeNoRepository(db.Orm, db.User);
        var service = new ConsigneeNoService(repo);
        await db.Sql("INSERT dbo.tb_Base_Consignee VALUES (4,'TEST','alpha-test','local',NULL,NULL,0,1)");
        var id = await repo.InsertAsync(Authorization("active", 4));
        await repo.InsertAsync(Authorization("inactive", 2));
        var orphan = await repo.InsertAsync(Authorization("missing", 99));
        var page = await service.PageAsync(new() { Keyword = " alpha-test " });
        var row = Assert.Single(page.Items);
        Assert.Equal(id, row.Id);
        Assert.Equal("alpha-test", row.ConsigneeName);
        Assert.Equal("PP", row.CustPortName);
        Assert.Equal(0, (await service.PageAsync(new() { Keyword = "deleted" })).Total);
        Assert.Equal(3, (await service.PageAsync(new() { Keyword = "PP", Size = 1 })).Total);
        Assert.Equal("missing", (await service.GetAsync(orphan))?.AuthzNo);
    }
}
