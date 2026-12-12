using LinkWin.Core.Dtos;
using LinkWin.Dtos.File;
using LinkWin.Ent.File;
using LinkWin.Repo.File;

namespace LinkWin.Serv.File;

public interface IFileService
{
    Task<PagedResult<FileDto>> PageAsync(FileQueryDto query);
    Task<FileDto?> GetAsync(long id);
    Task<string> GetUrlAsync(long id);
    Task<UploadResultDto> UploadAsync(UploadFileDto meta, string originalName, string? contentType, Stream content, CancellationToken ct = default);
    Task<(FileForm file, Bucket bucket, string objectKey)> OpenAsync(long id);
    Task DeleteAsync(long id, DeleteFileDto dto, CancellationToken ct = default);
}

public class FileService : IFileService
{
    private readonly FileRepository _repo;
    private readonly IObjectStore _store;
    private readonly ICurrentOperator _operator;

    public FileService(FileRepository repo, IObjectStore store, ICurrentOperator currentOperator)
    {
        _repo = repo;
        _store = store;
        _operator = currentOperator;
    }

    public async Task<PagedResult<FileDto>> PageAsync(FileQueryDto query)
    {
        var select = _repo.Select<FormFileVw, Bucket>()
            .LeftJoin((file, bucket) => file.BucketId == bucket.Id)
            .Where((file, _) => file.IsDeleted != true);

        if (query.BucketId is > 0)
            select = select.Where((file, _) => file.BucketId == query.BucketId);

        var keyword = query.Keyword?.Trim();
        if (!string.IsNullOrEmpty(keyword))
        {
            select = select.Where((file, _) =>
                (file.FileNameO != null && file.FileNameO.Contains(keyword)) ||
                (file.AppName != null && file.AppName.Contains(keyword)) ||
                (file.OwnerKey != null && file.OwnerKey.Contains(keyword)) ||
                (file.BucketName != null && file.BucketName.Contains(keyword)));
        }

        var total = await select.CountAsync();
        var rows = await select.OrderByDescending((file, _) => file.Id).Page(query.Page, query.Size).ToListAsync((file, bucket) => new { file, bucket });
        return new PagedResult<FileDto>
        {
            Total = total,
            Items = rows.Select(row => Map(row.file, row.bucket)).ToList()
        };
    }

    public async Task<FileDto?> GetAsync(long id)
    {
        var file = await _repo.Select<FormFileVw>().Where(x => x.Id == id).FirstAsync();
        if (file == null) return null;
        var bucket = file.BucketId is > 0 ? await _repo.GetAsync<Bucket>(file.BucketId.Value) : null;
        return Map(file, bucket);
    }

    public async Task<string> GetUrlAsync(long id)
    {
        var file = await RequireFileAsync(id);
        var area = await RequireAreaAsync(file.FileAreaId);
        var bucket = await RequireBucketAsync(area.BucketId);
        return ObjectKeys.PublicUrl(bucket.BindDomain, ObjectKeys.Build(area.AreaName, area.OwnerKey, file.OwnerId, file.FileNameN));
    }

    public async Task<UploadResultDto> UploadAsync(UploadFileDto meta, string originalName, string? contentType, Stream content, CancellationToken ct = default)
    {
        var bucket = await RequireBucketByNameAsync(meta.BucketName);
        ValidateOwner(meta.AppName, meta.AreaName, meta.OwnerKey, meta.OwnerId);
        var appName = meta.AppName!.Trim();
        var areaName = meta.AreaName!.Trim();
        var ownerKey = meta.OwnerKey!.Trim();
        var fileNameO = string.IsNullOrWhiteSpace(originalName) ? "file" : Path.GetFileName(originalName);
        var fileNameN = ObjectKeys.NewFileName(fileNameO);
        var objectKey = ObjectKeys.Build(areaName, ownerKey, meta.OwnerId, fileNameN);
        var areaId = await EnsureFileAreaIdAsync(bucket.Id, appName, areaName, ownerKey);

        var entity = new FileForm
        {
            FileAreaId = areaId,
            OwnerId = meta.OwnerId,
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
            await _repo.DeleteAsync<FileForm>(id);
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

    public async Task<(FileForm file, Bucket bucket, string objectKey)> OpenAsync(long id)
    {
        var file = await RequireFileAsync(id);
        var area = await RequireAreaAsync(file.FileAreaId);
        var bucket = await RequireBucketAsync(area.BucketId);
        var objectKey = ObjectKeys.Build(area.AreaName, area.OwnerKey, file.OwnerId, file.FileNameN);
        return (file, bucket, objectKey);
    }

    public async Task DeleteAsync(long id, DeleteFileDto dto, CancellationToken ct = default)
    {
        var file = await _repo.GetAsync<FileForm>(id) ?? throw new BusinessException("文件不存在", 404);
        var area = file.FileAreaId is > 0 ? await _repo.GetAsync<FileArea>(file.FileAreaId.Value) : null;
        if (area?.BucketId is > 0)
        {
            var bucket = await _repo.GetAsync<Bucket>(area.BucketId.Value);
            if (bucket?.BucketName != null && file.IsDeleted != true &&
                !string.IsNullOrWhiteSpace(area.AreaName) && !string.IsNullOrWhiteSpace(area.OwnerKey) &&
                file.OwnerId is > 0 && !string.IsNullOrWhiteSpace(file.FileNameN))
            {
                var objectKey = ObjectKeys.Build(area.AreaName, area.OwnerKey, file.OwnerId, file.FileNameN);
                if (await _store.ExistsAsync(bucket.BucketName, objectKey, ct))
                    await _store.DeleteAsync(bucket.BucketName, objectKey, ct);
            }
        }

        file.IsDeleted = true;
        file.DeleterId = dto.DeleterId;
        file.DeleterNic = Trim(dto.DeleterNic, 100);
        file.DeleteTime = DateTime.UtcNow;
        await _repo.UpdateAsync(file);
    }

    internal async Task<Bucket> RequireBucketByNameAsync(string? bucketName)
    {
        var name = bucketName?.Trim();
        if (string.IsNullOrEmpty(name)) throw new BusinessException("BucketName 不能为空");
        var bucket = await _repo.Select<Bucket>().Where(x => x.BucketName == name && x.IsDeleted != true).FirstAsync()
            ?? throw new BusinessException($"存储桶 {name} 不存在");
        return bucket;
    }

    internal async Task<int> EnsureFileAreaIdAsync(int bucketId, string appName, string areaName, string ownerKey)
    {
        var existing = await _repo.Select<FileArea>()
            .Where(x => x.BucketId == bucketId && x.AppName == appName && x.AreaName == areaName && x.OwnerKey == ownerKey && x.IsDeleted != true)
            .FirstAsync();
        if (existing != null) return existing.Id;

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
        var id = await _repo.InsertAsync(entity);
        if (id <= 0) throw new BusinessException("保存文件归属失败");
        return (int)id;
    }

    internal async Task<FileForm> RequireFileAsync(long id) =>
        await _repo.GetAsync<FileForm>(id) ?? throw new BusinessException("文件不存在", 404);

    internal async Task<FileArea> RequireAreaAsync(int? areaId)
    {
        if (areaId is not > 0) throw new BusinessException("文件归属不存在", 404);
        return await _repo.GetAsync<FileArea>(areaId.Value) ?? throw new BusinessException("文件归属不存在", 404);
    }

    internal async Task<Bucket> RequireBucketAsync(int? bucketId)
    {
        if (bucketId is not > 0) throw new BusinessException("文件对应的存储桶不存在", 404);
        var bucket = await _repo.GetAsync<Bucket>(bucketId.Value);
        if (bucket == null || string.IsNullOrEmpty(bucket.BucketName))
            throw new BusinessException("文件对应的存储桶不存在", 404);
        return bucket;
    }

    internal static void ValidateOwner(string? appName, string? areaName, string? ownerKey, long ownerId)
    {
        if (string.IsNullOrWhiteSpace(appName)) throw new BusinessException("AppName 不能为空");
        if (string.IsNullOrWhiteSpace(areaName)) throw new BusinessException("AreaName 不能为空");
        if (string.IsNullOrWhiteSpace(ownerKey)) throw new BusinessException("OwnerKey 不能为空");
        if (ownerId == 0) throw new BusinessException("OwnerId 不能为 0");
        if (GbkLength(appName.Trim()) > 50) throw new BusinessException("AppName 不能超过 50 个字节");
        if (GbkLength(areaName.Trim()) > 50) throw new BusinessException("AreaName 不能超过 50 个字节");
        if (GbkLength(ownerKey.Trim()) > 100) throw new BusinessException("OwnerKey 不能超过 100 个字节");
    }

    private static int GbkLength(string value)
    {
        var size = 0;
        foreach (var ch in value) size += ch <= 0x7f ? 1 : 2;
        return size;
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
        string? objectKey = null;
        string? url = null;
        if (file.AreaName != null && file.OwnerKey != null && file.OwnerId != null && file.FileNameN != null)
        {
            objectKey = $"{file.AreaName}/{file.OwnerKey}/{file.OwnerId}/{file.FileNameN}";
            url = ObjectKeys.PublicUrl(bucket?.BindDomain, objectKey);
        }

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
            FileUrl = url
        };
    }
}
