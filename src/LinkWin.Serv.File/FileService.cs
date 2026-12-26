using LinkWin.Dtos.File;
using LinkWin.Ent.File;
using LinkWin.Repo.File;

namespace LinkWin.Serv.File;

public partial class FileService : IFileService
{
    private readonly IFileRepository _repo;
    private readonly IBucketRepository _buckets;
    private readonly IFileAreaRepository _areas;
    private readonly IObjectStore _store;
    private readonly ICurrentOperator _operator;

    public FileService(IFileRepository repo, IBucketRepository buckets, IFileAreaRepository areas,
        IObjectStore store, ICurrentOperator currentOperator)
    {
        _repo = repo;
        _buckets = buckets;
        _areas = areas;
        _store = store;
        _operator = currentOperator;
    }

    public async Task<PagedResult<FileDto>> PageAsync(FileQueryDto query, CancellationToken ct = default)
    {
        var (total, rows) = await _repo.PageAsync(query, query.BucketId, ct);
        return new PagedResult<FileDto>
        {
            Total = total,
            Items = rows.Select(row => Map(row.File, row.Bucket)).ToList()
        };
    }

    public async Task<FileDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var file = await _repo.GetViewAsync(id, ct);
        if (file == null) return null;
        var bucket = file.BucketId is > 0 ? await _buckets.GetAsync(file.BucketId.Value, ct) : null;
        return Map(file, bucket);
    }

    public async Task<string> GetUrlAsync(long id, CancellationToken ct = default)
    {
        var (_, bucket, objectKey) = await OpenAsync(id, ct);
        return ObjectKeys.PublicUrl(bucket.BindDomain, objectKey);
    }

    public async Task<UploadResultDto> UploadAsync(UploadFileDto meta, string originalName, string? contentType, Stream content, CancellationToken ct = default)
    {
        var bucket = await RequireBucketByNameAsync(meta.BucketName);
        var area = await ResolveAreaAsync(bucket.Id, meta.AppName, meta.AreaName, meta.OwnerKey, meta.OwnerId, create: true);
        return await SaveFileAsync(bucket, area, meta.OwnerId, originalName, contentType, content, ct);
    }

    private async Task<UploadResultDto> SaveFileAsync(Bucket bucket, FileArea area,
        long ownerId, string originalName, string? contentType, Stream content, CancellationToken ct)
    {
        var fileNameO = string.IsNullOrWhiteSpace(originalName) ? "file" : Path.GetFileName(originalName);
        var fileNameN = ObjectKeys.NewFileName(fileNameO);
        var objectKey = ObjectKeys.Build(area, ownerId, fileNameN);

        var entity = new FileForm
        {
            FileAreaId = area.Id,
            OwnerId = ownerId,
            FileNameO = Trim(fileNameO, 100),
            FileNameN = fileNameN,
            FileType = Trim(contentType, 200),
            FileSize = content.CanSeek ? content.Length : null,
            IsDeleted = false,
            CreateTime = DateTime.UtcNow
        };
        var id = await _repo.InsertAsync(entity);
        if (id == 0) throw new BusinessException("保存文件记录失败");

        try
        {
            await _store.SaveAsync(bucket.BucketName!, objectKey, content, ct);
            if (entity.FileSize == null && content.CanSeek)
            {
                entity.Id = id;
                entity.FileSize = content.Length;
                await _repo.UpdateAsync(entity);
            }
        }
        catch
        {
            await _repo.DeleteAsync(id);
            throw;
        }

        return new UploadResultDto
        {
            Id = id,
            FileNameO = entity.FileNameO,
            FileNameN = entity.FileNameN,
            FileUrl = ObjectKeys.PublicUrl(bucket.BindDomain, objectKey)
        };
    }

    public async Task<(FileForm file, Bucket bucket, string objectKey)> OpenAsync(long id, CancellationToken ct = default)
    {
        var file = await RequireFileAsync(id, ct);
        var area = await RequireAreaAsync(file.FileAreaId, ct);
        var bucket = await RequireBucketAsync(area.BucketId, ct);
        var objectKey = ObjectKeys.Build(area, file.OwnerId, file.FileNameN);
        return (file, bucket, objectKey);
    }

    public async Task DeleteAsync(long id, DeleteFileDto dto, CancellationToken ct = default)
    {
        var file = await _repo.GetIncludingDeletedAsync(id, ct) ?? throw new BusinessException("文件不存在", ApiCodes.NotFound);
        if (file.IsDeleted != true)
        {
            FileDeleteTask? task = null;
            // Historical metadata-only records have no physical object.
            if (!string.IsNullOrWhiteSpace(file.FileNameN))
            {
                var area = await RequireAreaAsync(file.FileAreaId, ct);
                var bucket = await RequireBucketAsync(area.BucketId, ct);
                task = new FileDeleteTask
                {
                    FileId = id,
                    BucketName = bucket.BucketName!,
                    ObjectKey = ObjectKeys.Build(area, file.OwnerId, file.FileNameN),
                    RouteHash = RouteHash(bucket.BucketName!)
                };
            }
            await _repo.MarkDeletedAsync(file, _operator.UserId, Trim(_operator.UserNic, 100), task);
            if (task == null) return;
        }
        // Once committed, the worker owns any retry, including after a process restart.
        await ProcessDeleteAsync(id, ct);
    }

    private string RouteHash(string bucket) => Convert.ToHexString(
        System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(_store.Destination(bucket))));

    public Task<bool> ProcessDeleteAsync(long id, CancellationToken ct) =>
        _repo.WithDeleteLockAsync(id, async () =>
        {
            var task = await _repo.GetDeleteTaskAsync(id, ct);
            if (task == null || task.NextAttemptUtc > DateTime.UtcNow) return false;
            try
            {
                if (task.RouteHash == UserAvatar.PendingDeleteRoute)
                    await BindAvatarDeleteRouteAsync(task, ct);
                if (task.RouteHash != RouteHash(task.BucketName))
                    throw new InvalidOperationException("StorageRouteChanged");
                if (!await _repo.IsDeletedAsync(id, ct))
                    throw new InvalidOperationException("FileNotDeleted");
                await _store.DeleteAsync(task.BucketName, task.ObjectKey, ct);
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                // Provider messages may include signed URLs or credentials.
                var reason = ex switch
                {
                    InvalidOperationException { Message: "StorageRouteChanged" or "FileNotDeleted" } => ex.Message,
                    BusinessException business => $"StorageError {business.Code} ({ex.GetBaseException().GetType().Name})",
                    _ => ex.GetBaseException().GetType().Name
                };
                await _repo.RetryDeleteAsync(task, reason);
                Serilog.Log.Warning("文件 {FileId} 物理删除失败，已安排重试，第 {Attempt} 次，原因 {Reason}",
                    id, task.Attempts + 1, reason);
                return false;
            }
            await _repo.FinishDeleteAsync(id);
            return true;
        }, ct);

    internal async Task<Bucket> RequireBucketByNameAsync(string? bucketName)
    {
        var name = bucketName?.Trim();
        if (string.IsNullOrEmpty(name)) throw new BusinessException("BucketName 不能为空");
        var bucket = await _buckets.FindByNameAsync(name)
            ?? throw new BusinessException($"存储桶 {name} 不存在");
        return bucket;
    }

    internal async Task<FileArea> ResolveAreaAsync(int bucketId, string? appName, string? areaName, string? ownerKey,
        long ownerId, bool create)
    {
        appName = ObjectKeyRules.RequireDirectory(appName, "AppName", 50);
        areaName = ObjectKeyRules.RequireDirectory(areaName, "AreaName", 50);
        ownerKey = ObjectKeyRules.RequireDirectory(ownerKey, "OwnerKey", 100);
        if (ownerId == 0) throw new BusinessException("OwnerId 不能为 0");
        // SQL 匹配可能忽略大小写，对象存储区分大小写，读写都以文件夹配置为准。
        var existing = await _areas.FindAsync(bucketId, appName, areaName, ownerKey);
        if (existing != null) return existing;

        var entity = new FileArea
        {
            BucketId = bucketId,
            AppName = appName,
            AreaName = areaName,
            OwnerKey = ownerKey,
            IsDeleted = false,
            CreatorId = _operator.UserId,
            CreatorNic = FitVarchar(_operator.UserNic, 50),
            CreateTime = DateTime.UtcNow
        };
        if (create)
        {
            entity.Id = await _areas.InsertAsync(entity);
            if (entity.Id <= 0) throw new BusinessException("保存文件归属失败");
        }
        return entity;
    }

    internal async Task<FileForm> RequireFileAsync(long id, CancellationToken ct = default) =>
        await _repo.GetAsync(id, ct) ?? throw new BusinessException("文件不存在", ApiCodes.NotFound);

    internal async Task<FileArea> RequireAreaAsync(int? areaId, CancellationToken ct = default)
    {
        if (areaId is not > 0) throw new BusinessException("文件归属不存在", ApiCodes.NotFound);
        return await _areas.GetAsync(areaId.Value, ct) ?? throw new BusinessException("文件归属不存在", ApiCodes.NotFound);
    }

    // 既有文件和上传会话仍需按原存储位置读取或清理。新上传按名称查找未删除的桶。
    internal async Task<Bucket> RequireBucketAsync(int? bucketId, CancellationToken ct = default)
    {
        if (bucketId is not > 0) throw new BusinessException("文件对应的存储桶不存在", ApiCodes.NotFound);
        var bucket = await _buckets.GetIncludingDeletedAsync(bucketId.Value, ct);
        if (bucket == null || string.IsNullOrEmpty(bucket.BucketName))
            throw new BusinessException("文件对应的存储桶不存在", ApiCodes.NotFound);
        return bucket;
    }

    private static string FitVarchar(string? value, int maxBytes)
    {
        var text = value?.Trim() ?? "";
        var size = 0;
        var count = 0;
        foreach (var ch in text)
        {
            var next = size + (ch <= 0x7f ? 1 : 2);
            if (next > maxBytes) break;
            size = next;
            count++;
        }
        return text[..count];
    }

    internal static string? Trim(string? value, int max)
    {
        if (string.IsNullOrEmpty(value)) return value;
        var text = value.Trim();
        return text.Length <= max ? text : text[..max];
    }

    private static FileDto Map(FormFileVw file, Bucket? bucket)
    {
        var objectKey = ObjectKeys.TryBuild(file.AppName, file.AreaName, file.OwnerKey, file.OwnerId, file.FileNameN);

        return new FileDto
        {
            Id = file.Id,
            BucketId = file.BucketId,
            FileAreaId = file.FileAreaId,
            BucketName = file.BucketName ?? bucket?.BucketName,
            AppName = file.AppName,
            AreaName = file.AreaName,
            OwnerKey = file.OwnerKey,
            OwnerId = file.OwnerId,
            FileNameO = file.FileNameO,
            FileNameN = file.FileNameN,
            FileType = file.FileType,
            FileSize = file.FileSize,
            IsDeleted = file.IsDeleted,
            CreateTime = file.CreateTime,
            DeleterId = file.DeleterId,
            DeleterNic = file.DeleterNic,
            DeleteTime = file.DeleteTime,
            ObjectKey = objectKey,
            FileUrl = objectKey == null ? null : ObjectKeys.PublicUrl(bucket?.BindDomain, objectKey)
        };
    }
}
