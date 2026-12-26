using LinkWin.Api.File.BackgroundServices;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.File;
using LinkWin.Ent.File;
using LinkWin.Repo.File;
using LinkWin.Serv.File;
using Microsoft.Extensions.Logging.Abstractions;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class FileMaintenanceTests(TestDatabase db) : IDisposable
{
    private readonly DirectoryInfo root = Directory.CreateTempSubdirectory("LinkWinUpload-");
    private readonly FileRepository repo = new(db.Orm);
    private readonly BucketRepository buckets = new(db.Orm);
    private readonly FileAreaRepository areas = new(db.Orm);
    private readonly UploadRepository sessions = new(db.Orm);
    private readonly string bucket = Guid.NewGuid().ToString("N");

    private sealed class FailingStore(string path) : LocalObjectStore(path), IObjectStore
    {
        Task IObjectStore.DeleteAsync(string bucketName, string objectKey, CancellationToken ct) =>
            throw new IOException("simulated outage");
    }

    private async Task CreateBucket() =>
        await buckets.InsertAsync(new Bucket { BucketName = bucket, IsDeleted = false, IsActived = true });

    private Task<UploadResultDto> Upload(FileService files) => files.UploadAsync(
        new() { BucketName = bucket, AppName = "test", AreaName = "demo", OwnerKey = "test", OwnerId = 1 },
        "demo.txt", "text/plain", new MemoryStream([1, 2, 3]));

    [SqlFact]
    public async Task UploadsAndFileLinksUseConfiguredApplicationAndDirectoryCase()
    {
        await db.Sql("""
            CREATE OR ALTER VIEW dbo.vw_File_FormFile AS
            SELECT f.*, a.BucketId, a.AppName, a.AreaName, a.OwnerKey, b.BucketKind, b.BucketName
            FROM dbo.tb_File_FormFile f
            LEFT JOIN dbo.tb_File_FileArea a ON a.Id=f.FileAreaId
            LEFT JOIN dbo.tb_File_Bucket b ON b.Id=a.BucketId
            """);
        const string domain = "https://cdn.example.com";
        var bucketId = await buckets.InsertAsync(new Bucket
        {
            BucketName = bucket, BindDomain = domain, IsDeleted = false, IsActived = true
        });
        await areas.InsertAsync(new FileArea
        {
            BucketId = bucketId, AppName = "BZSS", AreaName = "Order", OwnerKey = "OdrHy", IsDeleted = false
        });
        var store = new LocalObjectStore(root.FullName);
        var files = new FileService(repo, buckets, areas, store, db.User);
        var uploads = new ChunkedUploadService(sessions, store, files);
        var regular = await files.UploadAsync(new()
        {
            BucketName = bucket, AppName = " bzss ", AreaName = "order", OwnerKey = "odrhy", OwnerId = 3
        }, "invoice.pdf", "application/pdf", new MemoryStream([1, 2, 3]));
        var plan = await uploads.InitiateAsync(new()
        {
            BucketName = bucket, AppName = "bzss", AreaName = " order ", OwnerKey = "odrhy", OwnerId = 3,
            FileName = "packing.pdf", FileSize = 3
        });
        await uploads.UploadChunkAsync(plan.SessionKey, 1, new MemoryStream([1, 2, 3]), 3);
        var chunked = await uploads.CompleteAsync(plan.SessionKey);
        Assert.Equal($"BZSS/Order/OdrHy/3/{chunked.FileNameN}", plan.ObjectKey);
        var page = await files.PageAsync(new() { BucketId = bucketId });
        Assert.Equal(2, page.Total);
        foreach (var (id, name, url) in new[]
        {
            (regular.Id, regular.FileNameN, regular.FileUrl), (chunked.Id, chunked.FileNameN, chunked.FileUrl)
        })
        {
            var key = $"BZSS/Order/OdrHy/3/{name}";
            Assert.Equal($"{domain}/{key}", url);
            Assert.Equal(url, await files.GetUrlAsync(id));
            Assert.Equal(key, (await files.OpenAsync(id)).objectKey);
            Assert.Equal(key, page.Items.Single(row => row.Id == id).ObjectKey);
            Assert.Equal(url, (await files.GetAsync(id))!.FileUrl);
            Assert.True(await store.ExistsAsync(bucket, key));
            Assert.False(await store.ExistsAsync(bucket, $"Order/OdrHy/3/{name}"));
            await files.DeleteAsync(id, new());
            Assert.False(await store.ExistsAsync(bucket, key));
        }
    }

    [SqlFact]
    public async Task AvatarUsesConfiguredFolderAndOnlyReadsOwnImages()
    {
        await CreateBucket();
        var files = new FileService(repo, buckets, areas, new LocalObjectStore(root.FullName), db.User);
        var png = Convert.FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=");
        await Assert.ThrowsAsync<BusinessException>(() => files.UploadAvatarAsync(new MemoryStream(png), default));
        var area = await areas.InsertAsync(new FileArea
        {
            BucketId = (await buckets.FindByNameAsync(bucket))!.Id, AppName = "BASE",
            AreaName = "Auth", OwnerKey = "User", IsDeleted = false
        });
        await Assert.ThrowsAsync<BusinessException>(() => files.UploadAvatarAsync(new MemoryStream(new byte[20]), default));
        await Assert.ThrowsAsync<BusinessException>(() => files.UploadAvatarAsync(new MemoryStream(new byte[UserAvatar.MaxBytes + 1]), default));
        var id = await files.UploadAvatarAsync(new MemoryStream(png), default);
        var record = await repo.GetAsync(id, default);
        Assert.Equal(area, record!.FileAreaId);
        Assert.Equal(db.User.UserId, record.OwnerId);
        Assert.Equal($"BASE/Auth/User/{db.User.UserId}/{record.FileNameN}", (await files.OpenAsync(id)).objectKey);
        var (stream, type) = await files.OpenAvatarAsync(id, default);
        Assert.Equal("image/png", type);
        await using (stream)
        {
            using var bytes = new MemoryStream();
            await stream.CopyToAsync(bytes);
            Assert.Equal(png, bytes.ToArray());
        }
        foreach (var (owner, key) in new[] { (db.User.UserId + 1, "User"), (db.User.UserId, "Other") })
        {
            var other = await files.UploadAsync(new()
            {
                BucketName = bucket, AppName = "BASE", AreaName = "Auth", OwnerKey = key, OwnerId = owner
            }, "test.png", "image/png", new MemoryStream(png));
            await Assert.ThrowsAsync<BusinessException>(() => files.OpenAvatarAsync((int)other.Id, default));
        }
        await files.DeleteAsync(id, new());
        await Assert.ThrowsAsync<BusinessException>(() => files.OpenAvatarAsync(id, default));
    }

    [SqlFact]
    public async Task QueueFailureRollsBackSoftDelete()
    {
        await CreateBucket();
        var files = new FileService(repo, buckets, areas, new LocalObjectStore(root.FullName), db.User);
        var id = (await Upload(files)).Id;
        await db.Sql($"ALTER TABLE dbo.tb_File_DeleteTask ADD CONSTRAINT CK_Test_Enqueue CHECK (FileId <> {id})");
        try
        {
            var error = await Record.ExceptionAsync(() => files.DeleteAsync(id, new()));
            Assert.NotNull(error);
            Assert.Contains("CK_Test_Enqueue", error.GetBaseException().Message);
            Assert.False((await repo.GetIncludingDeletedAsync(id))!.IsDeleted);
        }
        finally { await db.Sql("ALTER TABLE dbo.tb_File_DeleteTask DROP CONSTRAINT CK_Test_Enqueue"); }
    }

    [SqlFact]
    public async Task DeleteRetriesAfterOutageWithoutChangingActor()
    {
        await CreateBucket();
        var files = new FileService(repo, buckets, areas, new FailingStore(root.FullName), db.User);
        var id = (await Upload(files)).Id;
        var item = await files.OpenAsync(id);
        await new BucketService(buckets, db.User).SoftDeleteAsync(item.bucket.Id);
        await Assert.ThrowsAsync<BusinessException>(() => Upload(files));
        await files.DeleteAsync(id, new() { DeleterId = 99, DeleterNic = "forged" });
        await files.DeleteAsync(id, new());
        var row = await repo.GetIncludingDeletedAsync(id);
        Assert.True(row!.IsDeleted);
        Assert.Equal(db.User.UserId, row.DeleterId);
        Assert.Equal(db.User.UserNic, row.DeleterNic);
        await Assert.ThrowsAsync<BusinessException>(() => files.OpenAsync(id));
        var pending = await db.Orm.Select<FileDeleteTask>().Where(x => x.FileId == id).FirstAsync();
        Assert.Equal($"test/demo/test/1/{item.file.FileNameN}", pending.ObjectKey);
        Assert.Equal(1, pending.Attempts);
        Assert.Equal(nameof(IOException), pending.LastError);
        var store = new LocalObjectStore(root.FullName);
        Assert.True(await store.ExistsAsync(bucket, item.objectKey));
        await db.Sql($"UPDATE dbo.tb_File_DeleteTask SET NextAttemptUtc=DATEADD(minute,-1,SYSUTCDATETIME()) WHERE FileId={id}");
        var recovered = new FileService(repo, buckets, areas, store, db.User);
        var job = new FileDeleteJob(repo, recovered, NullLogger<FileDeleteJob>.Instance);
        await Task.WhenAll(job.RunAsync(10, default), job.RunAsync(10, default));
        Assert.False(await store.ExistsAsync(bucket, item.objectKey));
        Assert.False(await db.Orm.Select<FileDeleteTask>().Where(x => x.FileId == id).AnyAsync());
    }

    [SqlFact]
    public async Task PublishedObjectCanBeRegisteredAfterInterruptedMerge()
    {
        await CreateBucket();
        var store = new LocalObjectStore(root.FullName);
        var uploads = new ChunkedUploadService(sessions, store, new FileService(repo, buckets, areas, store, db.User));
        var plan = await uploads.InitiateAsync(new()
        {
            BucketName = bucket, AppName = "test", AreaName = "demo", OwnerKey = "test",
            OwnerId = 1, FileName = "resume.txt", FileSize = 3, ChunkSize = 4
        });
        var part = await uploads.UploadChunkAsync(plan.SessionKey, 1, new MemoryStream([1, 2, 3]), 3);
        var session = await db.Orm.Select<UploadSession>().Where(x => x.SessionKey == plan.SessionKey).FirstAsync();
        await sessions.MarkCompletingAsync(session);
        await store.CompleteMultipartAsync(bucket, plan.ObjectKey, plan.UploadId, [new(1, part.ETag)]);

        // The process stopped after the object became visible but before SQL commit.
        await Assert.ThrowsAsync<BusinessException>(() => uploads.AbortAsync(plan.SessionKey));
        var result = await uploads.CompleteAsync(plan.SessionKey);
        Assert.Equal(result.Id, (await uploads.CompleteAsync(plan.SessionKey)).Id);
        Assert.Equal(1, await db.Orm.Select<FileForm>().Where(x => x.FileNameN == result.FileNameN).CountAsync());
    }

    [SqlFact]
    public async Task DuplicatePartsAndCompletionAreIdempotentAndCleanupSkipsActiveSessions()
    {
        await CreateBucket();
        var store = new LocalObjectStore(root.FullName);
        var uploads = new ChunkedUploadService(sessions, store, new FileService(repo, buckets, areas, store, db.User));
        Task<InitiateUploadResultDto> Start() => uploads.InitiateAsync(new()
        {
            BucketName = bucket, AppName = "test", AreaName = "demo", OwnerKey = "test",
            OwnerId = 1, FileName = "demo.txt", FileSize = 6, ChunkSize = 4
        });
        Task Part(string key, int number, params byte[] bytes) =>
            uploads.UploadChunkAsync(key, number, new MemoryStream(bytes), bytes.Length);

        var key = (await Start()).SessionKey;
        await Assert.ThrowsAsync<BusinessException>(() => Part(key, 1, 1));
        await Task.WhenAll(Part(key, 1, 1, 2, 3, 4), Part(key, 1, 1, 2, 3, 4), Part(key, 2, 5, 6));
        Assert.Equal(2, (await uploads.GetStatusAsync(key)).UploadedChunks);
        var completed = await Task.WhenAll(uploads.CompleteAsync(key), uploads.CompleteAsync(key));
        Assert.Equal(completed[0].Id, completed[1].Id);

        var expired = await Start();
        var active = await Start();
        var merging = await Start();
        await Part(expired.SessionKey, 1, 1, 2, 3, 4);
        await db.Orm.Update<UploadSession>().Where(x => x.SessionKey == merging.SessionKey)
            .Set(x => x.Status, "Completing").ExecuteAffrowsAsync();
        await db.Orm.Update<UploadSession>()
            .Where(x => x.SessionKey == expired.SessionKey || x.SessionKey == merging.SessionKey || x.SessionKey == key)
            .Set(x => x.ExpireTime, DateTime.UtcNow.AddDays(-1)).ExecuteAffrowsAsync();
        var job = new UploadCleanupJob(sessions, uploads, NullLogger<UploadCleanupJob>.Instance);
        await job.RunAsync(1, default);
        Assert.Equal("Aborted", (await uploads.GetStatusAsync(expired.SessionKey)).Status);
        Assert.Equal("Completed", (await uploads.GetStatusAsync(key)).Status);
        Assert.Equal("Completing", (await uploads.GetStatusAsync(merging.SessionKey)).Status);
        Assert.Equal("InProgress", (await uploads.GetStatusAsync(active.SessionKey)).Status);
        Assert.False(Directory.Exists(Path.Combine(root.FullName, ".multipart", expired.UploadId)));
    }

    public void Dispose() => root.Delete(true);
}
