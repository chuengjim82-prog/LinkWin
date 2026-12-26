using LinkWin.Ent.File;

namespace LinkWin.Serv.File;

public partial class FileService
{
    public async Task<int> UploadAvatarAsync(Stream content, CancellationToken ct)
    {
        var userId = _operator.UserId;
        if (userId <= 0) throw new BusinessException("请先登录", ApiCodes.Unauthorized);
        if (!content.CanSeek || content.Length is < 12 or > UserAvatar.MaxBytes)
            throw new BusinessException("头像文件不能为空或超过 2 MB");

        var header = new byte[12];
        await content.ReadExactlyAsync(header, ct);
        content.Position = 0;
        var (name, type) = header switch
        {
            [0xff, 0xd8, 0xff, ..] => ("avatar.jpg", "image/jpeg"),
            [137, 80, 78, 71, 13, 10, 26, 10, ..] => ("avatar.png", "image/png"),
            _ when header.AsSpan(0, 4).SequenceEqual("RIFF"u8) &&
                header.AsSpan(8, 4).SequenceEqual("WEBP"u8) => ("avatar.webp", "image/webp"),
            _ => throw new BusinessException("头像仅支持 JPG、PNG 或 WebP 图片")
        };

        // 头像只写入管理员配置的目录，不接受客户端传入的存储桶或归属。
        var areas = await _areas.FindByOwnerAsync(UserAvatar.App, UserAvatar.Area, UserAvatar.Owner, ct);
        if (areas.Count != 1 || areas[0].BucketId is not int bucketId)
            throw new BusinessException("请配置唯一的 BASE / Auth / User 头像文件夹");
        var bucket = await _buckets.GetAsync(bucketId, ct);
        if (bucket == null || bucket.IsActived == false || string.IsNullOrWhiteSpace(bucket.BucketName))
            throw new BusinessException("头像文件夹的存储桶不可用");
        var result = await SaveFileAsync(bucket, areas[0].Id, areas[0].AreaName!, areas[0].OwnerKey!,
            userId, name, type, content, ct);
        if (result.Id is > 0 and <= int.MaxValue) return (int)result.Id;
        await DeleteAsync(result.Id, new(), ct);
        throw new BusinessException("头像文件编号超出范围");
    }

    // 基础服务不知道各存储桶的物理路由。持有文件删除锁时校验任务并在首次删除前固定路由。
    private async Task BindAvatarDeleteRouteAsync(FileDeleteTask task, CancellationToken ct)
    {
        var file = await _repo.GetIncludingDeletedAsync(task.FileId, ct);
        if (file?.IsDeleted != true || file.OwnerId is not > 0 || file.DeleterId != file.OwnerId)
            throw new InvalidOperationException("FileNotDeleted");
        var area = await RequireAreaAsync(file.FileAreaId, ct);
        var bucket = await RequireBucketAsync(area.BucketId, ct);
        if (area.AppName != UserAvatar.App || area.AreaName != UserAvatar.Area || area.OwnerKey != UserAvatar.Owner ||
            bucket.BucketName != task.BucketName ||
            ObjectKeys.Build(area.AreaName, area.OwnerKey, file.OwnerId, file.FileNameN) != task.ObjectKey)
            throw new InvalidOperationException("StorageRouteChanged");

        var hash = RouteHash(task.BucketName);
        if (await _repo.BindAvatarDeleteRouteAsync(task.FileId, hash, ct) != 1)
            throw new InvalidOperationException("StorageRouteChanged");
        task.RouteHash = hash;
    }

    public async Task<(Stream Content, string ContentType)> OpenAvatarAsync(int id, CancellationToken ct)
    {
        var file = await RequireFileAsync(id, ct);
        if (_operator.UserId <= 0 || file.OwnerId != _operator.UserId || !UserAvatar.IsImage(file.FileType, file.FileSize))
            throw new BusinessException("头像不存在", ApiCodes.NotFound);
        var area = await RequireAreaAsync(file.FileAreaId, ct);
        if (area.IsDeleted == true || area.AppName != UserAvatar.App || area.AreaName != UserAvatar.Area ||
            area.OwnerKey != UserAvatar.Owner)
            throw new BusinessException("头像不存在", ApiCodes.NotFound);
        var bucket = await RequireBucketAsync(area.BucketId, ct);
        var key = ObjectKeys.Build(area.AreaName, area.OwnerKey, file.OwnerId, file.FileNameN);
        return (await _store.OpenReadAsync(bucket.BucketName!, key, ct), file.FileType!);
    }
}
