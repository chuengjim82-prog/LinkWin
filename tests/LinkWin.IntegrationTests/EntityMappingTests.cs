using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;
using LinkWin.Ent.Base.Basc;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Ent.File;
using LinkWin.Ent.Logs;
using LinkWin.Entity;
using LinkWin.Repository;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class EntityMappingTests(TestDatabase db)
{
    [SqlFact]
    public void InheritedColumnsMatchTableAndViewShapes()
    {
        var code = db.Orm.CodeFirst;
        foreach (var type in new[] { typeof(ConsigneeNo), typeof(BjItem), typeof(FileArea),
                     typeof(FileForm), typeof(UploadSession), typeof(UploadChunk), typeof(LoginLog), typeof(AccessLog),
                     typeof(OperationLog), typeof(ExceptionLog), typeof(DataChangeLog),
                     typeof(LinkWin.Ent.Base.Auth.BaseRole), typeof(LinkWin.Ent.Base.Auth.AccountSession), typeof(ServicesView) })
        {
            var table = code.GetTableByEntity(type);
            var key = Assert.Single(table.Primarys);
            Assert.Equal("Id", key.CsName);
            Assert.Equal(typeof(int), key.CsType);
            Assert.Equal(type != typeof(ServicesView), key.Attribute.IsIdentity);
        }

        Assert.Equal(typeof(int), code.GetTableByEntity(typeof(UploadChunk)).ColumnsByCs[nameof(UploadChunk.SessionId)].CsType);
        Assert.Equal(typeof(long), code.GetTableByEntity(typeof(UploadChunk)).ColumnsByCs[nameof(UploadChunk.ChunkSize)].CsType);
        Assert.Equal(typeof(int), code.GetTableByEntity(typeof(FileDeleteTask)).ColumnsByCs[nameof(FileDeleteTask.FileId)].CsType);
        Assert.Equal(typeof(long?), code.GetTableByEntity(typeof(FileForm)).ColumnsByCs[nameof(FileForm.FileSize)].CsType);
        var kind = code.GetTableByEntity(typeof(OptionKind)).ColumnsByCs;
        Assert.Equal(typeof(int), kind[nameof(OptionKind.AppsId)].CsType);
        Assert.Equal(typeof(int), kind[nameof(OptionKind.NameLtId)].CsType);
        var option = code.GetTableByEntity(typeof(OptionItem)).ColumnsByCs;
        Assert.Equal(typeof(int), option[nameof(OptionItem.NameLtId)].CsType);
        Assert.DoesNotContain("NameCn", option.Keys);
        Assert.DoesNotContain("NameEn", option.Keys);
        Assert.DoesNotContain("NameAr", option.Keys);

        foreach (var type in new[] { typeof(Serv1Kind), typeof(Serv2Type), typeof(Serv3Name), typeof(Serv4Item) })
        {
            var catalog = code.GetTableByEntity(type).ColumnsByCs;
            Assert.Equal(typeof(int), catalog[nameof(CatalogRow.NameLtId)].CsType);
            Assert.DoesNotContain("NameCn", catalog.Keys);
            Assert.DoesNotContain("NameEn", catalog.Keys);
            Assert.DoesNotContain("NameAr", catalog.Keys);
        }

        var detail = code.GetTableByEntity(typeof(BjItem)).ColumnsByCs;
        Assert.DoesNotContain("UpdaterId", detail.Keys);
        Assert.DoesNotContain("UpdaterNic", detail.Keys);
        Assert.DoesNotContain("UpdateTime", detail.Keys);
        Assert.Equal(typeof(int), detail["CreatorId"].CsType);
        Assert.Equal(typeof(int?), code.GetTableByEntity(typeof(ConsigneeNo)).ColumnsByCs["FormFileId"].CsType);
    }

    [SqlFact]
    public async Task NullableCreationTimePreservesOldNullAndSetsTimeForNewRows()
    {
        db.Orm.CodeFirst.SyncStructure(typeof(OptionItem));
        await db.Orm.Insert(new OptionItem { ItemCode = "old", NameLtId = 1 }).ExecuteAffrowsAsync();
        var old = await db.Orm.Select<OptionItem>().Where(x => x.ItemCode == "old").FirstAsync();
        Assert.Null(old.CreateTime);

        var repo = new TestRepository<OptionItem, int>(db);
        int id = await repo.Insert(new() { ItemCode = "new", NameLtId = 2 });
        var row = Assert.IsType<OptionItem>(await repo.Get(id));
        Assert.Equal(2, row.NameLtId);
        Assert.NotNull(row.CreateTime);
        Assert.Equal(db.User.UserId, row.CreatorId);
    }

    [SqlFact]
    public async Task BigintKeyAboveIntMaxValueSurvivesInsertReadUpdateAndDelete()
    {
        db.Orm.CodeFirst.SyncStructure(typeof(LongRow));
        await db.Sql("DBCC CHECKIDENT ('TestLongRow', RESEED, 4294967296) WITH NO_INFOMSGS;");
        var repo = new TestRepository<LongRow, long>(db);
        long id = await repo.Insert(new() { Label = "created" });
        Assert.True(id > int.MaxValue);
        var row = Assert.IsType<LongRow>(await repo.Get(id));
        Assert.Equal(id, row.Id);
        row.Label = "updated";
        Assert.Equal(1, await repo.Update(row));
        var saved = Assert.IsType<LongRow>(await repo.Get(id));
        Assert.Equal("updated", saved.Label);
        Assert.Equal(db.User.UserId, saved.UpdaterId);
        Assert.Equal(1, await repo.Delete(id));
        Assert.Null(await repo.Get(id));
    }

    [Table(Name = "TestLongRow")]
    public class LongRow : AuditEntity<long>
    {
        public string Label { get; set; } = "";
    }

    private sealed class TestRepository<T, TKey>(TestDatabase db) : RepositoryBase<T, TKey>(db.Orm, db.User)
        where T : class, IAuditEntity<TKey>, new()
        where TKey : struct, IEquatable<TKey>
    {
        public Task<TKey> Insert(T row) => InsertEntityAsync(row);
        public Task<T?> Get(TKey id) => GetByIdAsync(id);
        public Task<int> Update(T row) => UpdateEntityAsync(row);
        public Task<int> Delete(TKey id) => SoftDeleteByIdAsync(id);
    }
}
