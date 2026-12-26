using LinkWin.Api.File.BackgroundServices;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.File;
using LinkWin.Repo.Base.Auth;
using LinkWin.Repo.File;
using LinkWin.Serv.File;
using Microsoft.Extensions.Logging.Abstractions;

namespace LinkWin.IntegrationTests;

public class AvatarReplacementTests : IDisposable
{
    private readonly DirectoryInfo root = Directory.CreateTempSubdirectory("LinkWinAvatar-");
    private sealed class OfflineStore(string path) : LocalObjectStore(path), IObjectStore
    {
        Task IObjectStore.DeleteAsync(string bucketName, string objectKey, CancellationToken ct) =>
            throw new IOException("temporary outage");
    }

    [SqlFact]
    public async Task ReplaceOnlyRetiresPreviousAvatarAfterBindingAndRetriesFailedDeletes()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(User), typeof(Bucket), typeof(FileArea), typeof(FileForm), typeof(FileDeleteTask));
        // 所有跨库语句都只访问临时测试库。
        orm.Aop.CommandBefore += (_, e) =>
            e.Command.CommandText = e.Command.CommandText.Replace("LinkWinFile.dbo.", "dbo.");
        var users = new UserRepository(orm, db.User);
        var files = new FileRepository(orm);
        var buckets = new BucketRepository(orm);
        var areas = new FileAreaRepository(orm);
        var local = new LocalObjectStore(root.FullName);
        var service = new FileService(files, buckets, areas, local, db.User);
        var userId = await users.InsertAsync(new User { UserName = "avatar", IsActived = true });
        Assert.Equal(db.User.UserId, userId);
        const string bucket = "test";
        var bucketId = await buckets.InsertAsync(new Bucket { BucketName = bucket, IsActived = true, IsDeleted = false });
        await areas.InsertAsync(new FileArea
        {
            BucketId = bucketId, AppName = "BASE", AreaName = "Auth", OwnerKey = "User", IsDeleted = false
        });
        var png = Convert.FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=");
        Task<int> Upload() => service.UploadAvatarAsync(new MemoryStream(png), default);
        Task Bind(int id) => users.SetMyAvatarAsync(id, default);
        var first = await Upload();
        await Bind(first);
        await Bind(first);
        await Assert.ThrowsAsync<BusinessException>(() => Bind(999999));
        var second = await Upload();
        Assert.Equal(first, (await users.GetAsync(userId))!.AvatarId);
        Assert.Null(await files.GetDeleteTaskAsync(first, default));

        await db.Sql($"ALTER TABLE dbo.tb_File_DeleteTask ADD CONSTRAINT CK_AvatarTest CHECK(FileId <> {first})");
        await Assert.ThrowsAnyAsync<Exception>(() => Bind(second));
        Assert.Equal(first, (await users.GetAsync(userId))!.AvatarId);
        Assert.NotNull(await files.GetAsync(first, default));
        await db.Sql("ALTER TABLE dbo.tb_File_DeleteTask DROP CONSTRAINT CK_AvatarTest");
        await Bind(second);
        await Assert.ThrowsAsync<BusinessException>(() => Bind(first));
        Assert.Equal(second, (await users.GetAsync(userId))!.AvatarId);
        Assert.Null(await files.GetAsync(first, default));
        var task = await files.GetDeleteTaskAsync(first, default);
        Assert.Equal(UserAvatar.PendingDeleteRoute, task!.RouteHash);
        Assert.Equal($"BASE/Auth/User/{userId}/{(await files.GetIncludingDeletedAsync(first))!.FileNameN}", task.ObjectKey);
        Assert.True(await local.ExistsAsync(bucket, task.ObjectKey));

        var offline = new FileService(files, buckets, areas, new OfflineStore(root.FullName), db.User);
        Assert.False(await offline.ProcessDeleteAsync(first, default));
        var retry = await files.GetDeleteTaskAsync(first, default);
        Assert.Equal(1, retry!.Attempts);
        Assert.NotEqual(UserAvatar.PendingDeleteRoute, retry.RouteHash);
        await db.Sql($"UPDATE dbo.tb_File_DeleteTask SET NextAttemptUtc=DATEADD(minute,-1,SYSUTCDATETIME()) WHERE FileId={first}");
        var worker = new FileDeleteJob(files, service, NullLogger<FileDeleteJob>.Instance);
        await worker.RunAsync(10, default);
        Assert.False(await local.ExistsAsync(bucket, task.ObjectKey));
        Assert.Null(await files.GetDeleteTaskAsync(first, default));
        var (image, _) = await service.OpenAvatarAsync(second, default);
        await image.DisposeAsync();

        var third = await Upload();
        var fourth = await Upload();
        await Task.WhenAll(Bind(third), Bind(fourth));
        var active = (await users.GetAsync(userId))!.AvatarId;
        Assert.Contains(active, new[] { third, fourth });
        await worker.RunAsync(10, default);
        Assert.Single(await orm.Select<FileForm>().Where(f => f.IsDeleted == false).ToListAsync());
        Assert.NotNull(await files.GetAsync(active, default));
        Assert.False(await orm.Select<FileDeleteTask>().AnyAsync());

        // 旧数据如有共享引用，换头像时不能删除其他账号仍在使用的文件。
        await users.InsertAsync(new User { UserName = "another", IsActived = true, AvatarId = active });
        await Bind(await Upload());
        Assert.NotNull(await files.GetAsync(active, default));
        Assert.Null(await files.GetDeleteTaskAsync(active, default));
    }

    public void Dispose() => root.Delete(true);
}
