using LinkWin.Dtos.File;
using LinkWin.Ent.File;
using LinkWin.Repo.File;

namespace LinkWin.Serv.File;

public class FileAreaService : IFileAreaService
{
    private readonly IFileAreaRepository _repo;
    private readonly IBucketRepository _buckets;
    private readonly ICurrentOperator _operator;

    public FileAreaService(IFileAreaRepository repo, IBucketRepository buckets, ICurrentOperator current)
    {
        _repo = repo;
        _buckets = buckets;
        _operator = current;
    }

    public async Task<PagedResult<FileAreaDto>> PageAsync(PagedQuery query, CancellationToken ct = default)
    {
        var (total, rows) = await _repo.PageAsync(query, ct);
        return new PagedResult<FileAreaDto>
        {
            Total = total,
            Items = rows.Select(row => Map(row.Area, row.Bucket)).ToList()
        };
    }

    public async Task<int> CreateAsync(FileAreaSaveDto dto)
    {
        var bucketId = await RequireBucketIdAsync(dto.BucketId);
        var appName = RequireText(dto.AppName, "应用", 50);
        var areaName = RequireText(dto.AreaName, "区域", 50);
        var ownerKey = RequireText(dto.OwnerKey, "归属", 100);
        await EnsureUniqueAsync(0, bucketId, appName, areaName, ownerKey);
        var entity = new FileArea
        {
            BucketId = bucketId,
            AppName = appName,
            AreaName = areaName,
            OwnerKey = ownerKey,
            SortIndex = dto.SortIndex,
            Remark = NormalizeRemark(dto.Remark),
            IsDeleted = false,
            CreatorId = _operator.UserId,
            CreatorNic = FitNic(_operator.UserNic),
            CreateTime = DateTime.UtcNow
        };
        var id = await _repo.InsertAsync(entity);
        if (id <= 0) throw new BusinessException("保存文件夹失败");
        return id;
    }

    public async Task UpdateAsync(int id, FileAreaSaveDto dto)
    {
        var entity = await _repo.GetAsync(id) ?? throw new BusinessException("文件夹不存在", ApiCodes.NotFound);
        if (entity.IsDeleted == true) throw new BusinessException("文件夹已删除", ApiCodes.NotFound);
        var bucketId = await RequireBucketIdAsync(dto.BucketId);
        var appName = RequireText(dto.AppName, "应用", 50);
        var areaName = RequireText(dto.AreaName, "区域", 50);
        var ownerKey = RequireText(dto.OwnerKey, "归属", 100);
        await EnsureUniqueAsync(id, bucketId, appName, areaName, ownerKey);
        entity.BucketId = bucketId;
        entity.AppName = appName;
        entity.AreaName = areaName;
        entity.OwnerKey = ownerKey;
        entity.SortIndex = dto.SortIndex;
        entity.Remark = NormalizeRemark(dto.Remark);
        entity.UpdaterId = _operator.UserId;
        entity.UpdaterNic = FitNic(_operator.UserNic);
        entity.UpdateTime = DateTime.UtcNow;
        await _repo.UpdateAsync(entity);
    }

    public async Task SoftDeleteAsync(int id)
    {
        var entity = await _repo.GetAsync(id) ?? throw new BusinessException("文件夹不存在", ApiCodes.NotFound);
        if (entity.IsDeleted == true) return;
        var used = await _repo.HasFilesAsync(id);
        if (used) throw new BusinessException("文件夹下仍有文件，不能删除");
        entity.IsDeleted = true;
        entity.DeleterId = _operator.UserId;
        entity.DeleterNic = FitNic(_operator.UserNic);
        entity.DeleteTime = DateTime.UtcNow;
        await _repo.UpdateAsync(entity);
    }

    private async Task<int> RequireBucketIdAsync(int bucketId)
    {
        if (bucketId <= 0) throw new BusinessException("请选择存储桶");
        var bucket = await _buckets.GetAsync(bucketId);
        if (bucket == null) throw new BusinessException("存储桶不存在", ApiCodes.NotFound);
        return bucket.Id;
    }

    private async Task EnsureUniqueAsync(int id, int bucketId, string appName, string areaName, string ownerKey)
    {
        var duplicated = await _repo.FindAsync(bucketId, appName, areaName, ownerKey, id) != null;
        if (duplicated) throw new BusinessException("同一存储桶下已有相同的应用、区域和归属");
    }

    private static string RequireText(string? value, string label, int maxBytes)
    {
        var text = value?.Trim() ?? "";
        if (text.Length == 0) throw new BusinessException($"请填写{label}");
        if (GbkLength(text) > maxBytes) throw new BusinessException($"{label}不能超过 {maxBytes} 个字节");
        return text;
    }

    private static string? NormalizeRemark(string? remark)
    {
        var value = remark?.Trim();
        if (string.IsNullOrEmpty(value)) return null;
        if (GbkLength(value) > 255) throw new BusinessException("备注不能超过 255 个字节");
        return value;
    }

    private static int GbkLength(string value)
    {
        var size = 0;
        foreach (var ch in value) size += ch <= 0x7f ? 1 : 2;
        return size;
    }

    private static string FitNic(string? nic)
    {
        var text = nic?.Trim() ?? "";
        var size = 0;
        var count = 0;
        foreach (var ch in text)
        {
            var next = size + (ch <= 0x7f ? 1 : 2);
            if (next > 50) break;
            size = next;
            count++;
        }
        return text[..count];
    }

    private static FileAreaDto Map(FileArea area, Bucket? bucket) => new()
    {
        Id = area.Id,
        BucketId = area.BucketId,
        BucketName = bucket?.BucketName,
        AppName = area.AppName,
        AreaName = area.AreaName,
        OwnerKey = area.OwnerKey,
        SortIndex = area.SortIndex,
        Remark = area.Remark,
        CreatorId = area.CreatorId,
        CreatorNic = area.CreatorNic,
        CreateTime = area.CreateTime,
        UpdaterId = area.UpdaterId,
        UpdaterNic = area.UpdaterNic,
        UpdateTime = area.UpdateTime
    };
}
