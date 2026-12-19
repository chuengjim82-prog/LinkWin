using LinkWin.Dtos.File;
using LinkWin.Ent.File;
using LinkWin.Repo.File;

namespace LinkWin.Serv.File;

public interface IChunkedUploadService
{
    Task<InitiateUploadResultDto> InitiateAsync(InitiateUploadDto request, CancellationToken ct = default);
    Task<UploadChunkResultDto> UploadChunkAsync(string sessionKey, int partNumber, Stream content, long chunkSize, CancellationToken ct = default);
    Task<UploadStatusDto> GetStatusAsync(string sessionKey, CancellationToken ct = default);
    Task<CompleteUploadResultDto> CompleteAsync(string sessionKey, CancellationToken ct = default);
    Task AbortAsync(string sessionKey, CancellationToken ct = default);
}

public class ChunkedUploadService : IChunkedUploadService
{
    private const int DefaultChunkSize = 2 * 1024 * 1024;
    private const int SessionMinutes = 60;

    private readonly FileRepository _repo;
    private readonly IObjectStore _store;
    private readonly FileService _files;

    public ChunkedUploadService(FileRepository repo, IObjectStore store, FileService files)
    {
        _repo = repo;
        _store = store;
        _files = files;
    }

    public async Task<InitiateUploadResultDto> InitiateAsync(InitiateUploadDto request, CancellationToken ct = default)
    {
        var bucket = await _files.RequireBucketByNameAsync(request.BucketName);
        FileService.ValidateOwner(request.AppName, request.AreaName, request.OwnerKey, request.OwnerId);
        if (string.IsNullOrWhiteSpace(request.FileName)) throw new BusinessException("FileName 不能为空");
        if (request.FileSize <= 0) throw new BusinessException("FileSize 必须大于 0");

        var chunkSize = request.ChunkSize is > 0 and <= CloudTransfer.MaxPartSize ? request.ChunkSize.Value : DefaultChunkSize;
        if (request.FileSize > 10000L * chunkSize) throw new BusinessException("分片数量过多");
        var totalChunks = (int)((request.FileSize - 1) / chunkSize + 1);

        var fileNameN = ObjectKeys.NewFileName(request.FileName);
        var objectKey = ObjectKeys.Build(request.AreaName, request.OwnerKey, request.OwnerId, fileNameN);
        var uploadId = await _store.BeginMultipartAsync(bucket.BucketName!, objectKey, ct);
        var now = DateTime.UtcNow;
        var session = new UploadSession
        {
            SessionKey = Guid.NewGuid().ToString("N"),
            OssUploadId = uploadId,
            BucketId = bucket.Id,
            ObjectKey = objectKey,
            AppName = request.AppName!.Trim(),
            AreaName = request.AreaName!.Trim(),
            OwnerKey = request.OwnerKey!.Trim(),
            OwnerId = request.OwnerId,
            FileNameOriginal = FileService.Trim(Path.GetFileName(request.FileName), 200),
            FileNameNew = fileNameN,
            FileType = FileService.Trim(request.FileType, 200),
            FileSize = request.FileSize,
            ChunkSize = chunkSize,
            TotalChunks = totalChunks,
            UploadedChunks = 0,
            Status = "InProgress",
            CreateTime = now,
            UpdateTime = now,
            ExpireTime = now.AddMinutes(SessionMinutes)
        };

        try
        {
            await _repo.InsertAsync(session);
        }
        catch
        {
            try { await _store.AbortMultipartAsync(bucket.BucketName!, objectKey, uploadId, CancellationToken.None); }
            catch (Exception ex) { Serilog.Log.Warning("初始化失败后清理分片失败: {Type}", ex.GetType().Name); }
            throw;
        }

        return new InitiateUploadResultDto
        {
            SessionKey = session.SessionKey,
            UploadId = uploadId,
            ObjectKey = objectKey,
            ChunkSize = chunkSize,
            TotalChunks = totalChunks,
            ExpireTime = session.ExpireTime
        };
    }

    public Task<UploadChunkResultDto> UploadChunkAsync(string sessionKey, int partNumber, Stream content, long chunkSize, CancellationToken ct = default) =>
        _repo.WithUploadLockAsync(sessionKey, () => SavePartAsync(sessionKey, partNumber, content, chunkSize, ct), ct);

    private async Task<UploadChunkResultDto> SavePartAsync(string sessionKey, int partNumber, Stream content, long chunkSize, CancellationToken ct)
    {
        var session = await RequireSessionAsync(sessionKey);
        EnsureActive(session);
        if (partNumber < 1 || partNumber > session.TotalChunks)
            throw new BusinessException($"分片编号必须在 1 到 {session.TotalChunks} 之间");

        if (chunkSize != ExpectedSize(session, partNumber) || chunkSize is <= 0 or > CloudTransfer.MaxPartSize
            || (content.CanSeek && content.Length - content.Position != chunkSize))
            throw new BusinessException("分片长度与上传计划不符");

        var existing = await _repo.Select<UploadChunk>()
            .Where(x => x.SessionId == session.Id && x.PartNumber == partNumber && x.Status == "Uploaded")
            .FirstAsync();
        if (existing != null)
        {
            return Result(session, partNumber, existing.ETag ?? "");
        }

        var bucket = await _files.RequireBucketAsync(session.BucketId);
        // MVC 提供可定位的分片流；其余输入最多只缓存已校验过大小的一片。
        using var buffered = content.CanSeek ? null : await BufferPartAsync(content, (int)chunkSize, ct);
        var etag = await _store.SavePartAsync(bucket.BucketName!, session.ObjectKey, session.OssUploadId, partNumber, buffered ?? content, ct);
        if (string.IsNullOrWhiteSpace(etag)) throw new BusinessException("存储服务未返回分片 ETag", ApiCodes.BadGateway);
        await _repo.CommitPartAsync(session, new UploadChunk
        {
            SessionId = session.Id,
            PartNumber = partNumber,
            ChunkSize = chunkSize,
            ETag = etag,
            Status = "Uploaded",
            UploadTime = DateTime.UtcNow
        });

        return Result(session, partNumber, etag);
    }

    public async Task<UploadStatusDto> GetStatusAsync(string sessionKey, CancellationToken ct = default)
    {
        var session = await RequireSessionAsync(sessionKey, ct);
        var parts = await _repo.Select<UploadChunk>()
            .Where(x => x.SessionId == session.Id && x.Status == "Uploaded")
            .ToListAsync(x => x.PartNumber, ct);
        parts.Sort();
        var expired = session.Status == "InProgress" && DateTime.UtcNow > session.ExpireTime;
        return new UploadStatusDto
        {
            SessionKey = session.SessionKey,
            Status = expired && session.Status == "InProgress" ? "Expired" : session.Status,
            TotalChunks = session.TotalChunks,
            UploadedChunks = parts.Count,
            UploadedParts = parts,
            PercentComplete = session.TotalChunks == 0 ? 0 : parts.Count * 100d / session.TotalChunks,
            ExpireTime = session.ExpireTime,
            IsExpired = expired
        };
    }

    public Task<CompleteUploadResultDto> CompleteAsync(string sessionKey, CancellationToken ct = default) =>
        _repo.WithUploadLockAsync(sessionKey, () => CompleteLockedAsync(sessionKey, ct), ct);

    private async Task<CompleteUploadResultDto> CompleteLockedAsync(string sessionKey, CancellationToken ct)
    {
        var session = await RequireSessionAsync(sessionKey);
        var bucket = await _files.RequireBucketAsync(session.BucketId);
        if (session.Status == "Completed")
        {
            var existing = await _repo.Select<FileForm>()
                .Where(x => x.FileNameN == session.FileNameNew && x.OwnerId == session.OwnerId &&
                    (x.IsDeleted == false || x.IsDeleted == null)).FirstAsync(ct)
                ?? throw new BusinessException("已完成的文件记录不存在", ApiCodes.NotFound);
            return CompletionResult(session, bucket, existing, "");
        }

        var recovering = session.Status == "Completing";
        if (!recovering) EnsureActive(session);
        var uploaded = await _repo.Select<UploadChunk>()
            .Where(x => x.SessionId == session.Id && x.Status == "Uploaded")
            .OrderBy(x => x.PartNumber).ToListAsync();
        if (uploaded.Count != session.TotalChunks)
            throw new BusinessException($"分片未完成，已上传 {uploaded.Count} 个，共 {session.TotalChunks} 个");

        var parts = new List<ObjectPart>(uploaded.Count);
        foreach (var part in uploaded)
        {
            if (part.PartNumber != parts.Count + 1 || part.ChunkSize != ExpectedSize(session, part.PartNumber)
                || string.IsNullOrWhiteSpace(part.ETag))
                throw new BusinessException("分片编号、大小或 ETag 无效");
            parts.Add(new ObjectPart(part.PartNumber, part.ETag));
        }

        FileService.ValidateOwner(session.AppName, session.AreaName, session.OwnerKey, session.OwnerId ?? 0);
        var areaId = await _files.EnsureFileAreaIdAsync(session.BucketId, session.AppName!.Trim(),
            session.AreaName!.Trim(), session.OwnerKey!.Trim());
        ct.ThrowIfCancellationRequested();
        if (!recovering) await _repo.MarkCompletingAsync(session);

        // 远端合并不能随 SQL 回滚。重试先核对唯一对象键和长度，再决定是否需要重新合并。
        var stored = recovering ? await _store.InspectAsync(bucket.BucketName!, session.ObjectKey, ct) : null;
        if (stored != null && stored.Length != session.FileSize)
            throw new BusinessException("已合并对象长度不符，停止登记", ApiCodes.Conflict);
        var tag = stored?.ETag ?? await _store.CompleteMultipartAsync(bucket.BucketName!,
            session.ObjectKey, session.OssUploadId, parts, ct);

        var file = new FileForm
        {
            FileAreaId = areaId,
            OwnerId = session.OwnerId,
            FileNameO = FileService.Trim(session.FileNameOriginal, 100),
            FileNameN = session.FileNameNew,
            FileType = session.FileType,
            FileSize = session.FileSize,
            IsDeleted = false,
            CreateTime = DateTime.UtcNow
        };
        // 对象已发布后即使调用方断开也要完成登记。
        await _repo.CommitUploadAsync(session, file);
        return CompletionResult(session, bucket, file, tag);
    }

    private static CompleteUploadResultDto CompletionResult(UploadSession session, Bucket bucket, FileForm file, string tag) => new()
    {
        Id = file.Id,
        FileNameO = file.FileNameO ?? "",
        FileNameN = file.FileNameN ?? "",
        FileUrl = ObjectKeys.PublicUrl(bucket.BindDomain, session.ObjectKey),
        ETag = tag
    };

    public Task AbortAsync(string sessionKey, CancellationToken ct = default) =>
        AbortCoreAsync(sessionKey, null, ct);

    public Task<bool> CleanupExpiredAsync(string sessionKey, DateTime cutoff, CancellationToken ct) =>
        AbortCoreAsync(sessionKey, cutoff, ct);

    private Task<bool> AbortCoreAsync(string sessionKey, DateTime? cutoff, CancellationToken ct) =>
        _repo.WithUploadLockAsync(sessionKey, async () =>
        {
            var session = await _repo.Select<UploadSession>().Where(x => x.SessionKey == sessionKey).FirstAsync(ct);
            if (cutoff.HasValue && (session == null || session.ExpireTime >= cutoff.Value ||
                session.Status is not ("InProgress" or "Expired" or "Aborting"))) return false;
            if (session == null || session.Status == "Aborted") return true;
            if (session.Status == "Completed") throw new BusinessException("已完成的上传不能取消");
            var bucket = await _files.RequireBucketAsync(session.BucketId);
            if (session.Status == "Completing" && await _store.ExistsAsync(bucket.BucketName!, session.ObjectKey, ct))
                throw new BusinessException("文件已合并，请重试完成上传", ApiCodes.Conflict);

            if (session.Status != "Aborting") await _repo.MarkAbortingAsync(session);
            await _store.AbortMultipartAsync(bucket.BucketName!, session.ObjectKey, session.OssUploadId, ct);
            await _repo.CommitAbortAsync(session);
            return true;
        }, ct);

    private static async Task<MemoryStream> BufferPartAsync(Stream input, int size, CancellationToken ct)
    {
        var bytes = new byte[size];
        if (await input.ReadAtLeastAsync(bytes, size, false, ct) != size || await input.ReadAsync(new byte[1], ct) != 0)
            throw new BusinessException("分片长度与上传计划不符");
        return new MemoryStream(bytes, 0, size, false, true);
    }

    private static long ExpectedSize(UploadSession session, int number) =>
        number == session.TotalChunks ? session.FileSize - (long)(number - 1) * session.ChunkSize : session.ChunkSize;

    private async Task<UploadSession> RequireSessionAsync(string sessionKey, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(sessionKey)) throw new BusinessException("SessionKey 不能为空");
        return await _repo.Select<UploadSession>().Where(x => x.SessionKey == sessionKey).FirstAsync(ct)
            ?? throw new BusinessException("上传会话不存在", ApiCodes.NotFound);
    }

    private static void EnsureActive(UploadSession session)
    {
        if (session.Status != "InProgress") throw new BusinessException($"上传会话状态无效: {session.Status}");
        if (DateTime.UtcNow > session.ExpireTime) throw new BusinessException("上传会话已过期");
    }

    private static UploadChunkResultDto Result(UploadSession session, int partNumber, string etag) => new()
    {
        PartNumber = partNumber,
        ETag = etag,
        UploadedChunks = session.UploadedChunks,
        TotalChunks = session.TotalChunks,
        PercentComplete = session.TotalChunks == 0 ? 0 : session.UploadedChunks * 100d / session.TotalChunks
    };
}
