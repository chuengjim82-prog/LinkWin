using LinkWin.Core.Dtos;
using LinkWin.Dtos.File;
using LinkWin.Ent.File;
using LinkWin.Repo.File;
using LinkWin.Serv.File;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class BucketRepositoryTests(TestDatabase db)
{
    private static async Task AssertNotFound(Func<Task> action)
    {
        var error = await Assert.ThrowsAsync<BusinessException>(action);
        Assert.Equal(ApiCodes.NotFound, error.Code);
    }

    [SqlFact]
    public async Task SoftDeleteHidesBucketAndRejectsStaleWrites()
    {
        var repository = new BucketRepository(db.Orm);
        var service = new BucketService(repository, db.User);
        var dto = new BucketSaveDto
        {
            BucketName = Guid.NewGuid().ToString("N"),
            BucketKind = "Local",
            BindDomain = "files.example.test"
        };
        int id = await service.CreateAsync(dto);
        Assert.True(id > 0);
        dto.Remark = "before deletion";
        await service.UpdateAsync(id, dto);
        var query = new PagedQuery { Keyword = dto.BucketName };
        Assert.Equal(id, Assert.Single((await service.PageAsync(query)).Items).Id);

        // 模拟另一请求在软删除前已读取该行，删除后才提交更新。
        var stale = Assert.IsType<Bucket>(await repository.GetAsync(id));
        await service.SoftDeleteAsync(id);
        Assert.Null(await service.GetAsync(id));
        Assert.Null(await repository.FindByNameAsync(dto.BucketName));
        Assert.DoesNotContain(await service.ListAsync(), x => x.Id == id);
        Assert.Equal(0, (await service.PageAsync(query)).Total);
        await AssertNotFound(() => service.UpdateAsync(id, dto));
        await AssertNotFound(() => service.DeactivateAsync(id));
        await AssertNotFound(() => service.SoftDeleteAsync(id));
        stale.Remark = "stale";
        await AssertNotFound(() => repository.UpdateAsync(stale));

        var deleted = Assert.IsType<Bucket>(await repository.GetIncludingDeletedAsync(id));
        Assert.True(deleted.IsDeleted);
        Assert.Equal(db.User.UserId, deleted.DeleterId);
        Assert.Equal(dto.Remark, deleted.Remark);
        await service.DeleteAsync(id);
        Assert.Null(await repository.GetIncludingDeletedAsync(id));
    }

    [SqlFact]
    public async Task FileAreaSearchResolvesBucketAndRejectsDuplicateArea()
    {
        var buckets = new BucketRepository(db.Orm);
        var areas = new FileAreaService(new FileAreaRepository(db.Orm), buckets, db.User);
        var name = Guid.NewGuid().ToString("N");
        int bucketId = await buckets.InsertAsync(new Bucket { BucketName = name, IsDeleted = false, IsActived = true });
        var input = new FileAreaSaveDto { BucketId = bucketId, AppName = "test", AreaName = "docs", OwnerKey = "order" };
        int id = await areas.CreateAsync(input);
        await Assert.ThrowsAsync<BusinessException>(() => areas.CreateAsync(input));
        input.Remark = "updated";
        await areas.UpdateAsync(id, input);
        var query = new PagedQuery { Keyword = name };
        var area = Assert.Single((await areas.PageAsync(query)).Items);
        Assert.Equal(id, area.Id);
        Assert.Equal(name, area.BucketName);
        Assert.Equal(input.Remark, area.Remark);
        await areas.SoftDeleteAsync(id);
        Assert.Empty((await areas.PageAsync(query)).Items);
    }

    [SqlFact]
    public async Task NullDeletionFlagStillAllowsReadAndUpdate()
    {
        var repository = new BucketRepository(db.Orm);
        var service = new BucketService(repository, db.User);
        var id = await repository.InsertAsync(new Bucket
        {
            BucketName = Guid.NewGuid().ToString("N"), IsDeleted = null, IsActived = true
        });
        Assert.True((await service.GetAsync(id))!.IsActived);
        await service.DeactivateAsync(id);
        Assert.False((await service.GetAsync(id))!.IsActived);
    }
}
