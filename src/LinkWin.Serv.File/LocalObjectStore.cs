using System.Security.Cryptography;

namespace LinkWin.Serv.File;

public class LocalObjectStore : IObjectStore
{
    private readonly string _root;
    public string Destination(string bucketName) => $"local|{_root}|{bucketName}";

    public LocalObjectStore(string root)
    {
        _root = Path.GetFullPath(string.IsNullOrWhiteSpace(root) ? "storage" : root);
        // 站点目录不可写时不要在启动阶段抛出，否则 IIS 会返回 500.30。真正写入时再创建。
        try
        {
            Directory.CreateDirectory(_root);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
        }
    }

    public async Task SaveAsync(string bucketName, string objectKey, Stream content, CancellationToken ct = default)
    {
        var path = ObjectPath(bucketName, objectKey);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        await using var file = System.IO.File.Create(path);
        await content.CopyToAsync(file, ct);
    }

    public Task<Stream> OpenReadAsync(string bucketName, string objectKey, CancellationToken ct = default)
    {
        var path = ObjectPath(bucketName, objectKey);
        if (!System.IO.File.Exists(path)) throw new BusinessException("文件内容不存在", ApiCodes.NotFound);
        Stream stream = System.IO.File.OpenRead(path);
        return Task.FromResult(stream);
    }

    public async Task<StoredObject?> InspectAsync(string bucketName, string objectKey, CancellationToken ct = default)
    {
        var path = ObjectPath(bucketName, objectKey);
        var info = new FileInfo(path);
        return info.Exists ? new StoredObject(info.Length, await HashFileAsync(path, ct)) : null;
    }

    public Task<bool> ExistsAsync(string bucketName, string objectKey, CancellationToken ct = default) =>
        Task.FromResult(System.IO.File.Exists(ObjectPath(bucketName, objectKey)));

    public Task DeleteAsync(string bucketName, string objectKey, CancellationToken ct = default)
    {
        var path = ObjectPath(bucketName, objectKey);
        try { System.IO.File.Delete(path); }
        catch (DirectoryNotFoundException) { }
        return Task.CompletedTask;
    }

    public Task<string> BeginMultipartAsync(string bucketName, string objectKey, CancellationToken ct = default)
    {
        var uploadId = Guid.NewGuid().ToString("N");
        Directory.CreateDirectory(PartDir(uploadId));
        return Task.FromResult(uploadId);
    }

    public async Task<string> SavePartAsync(string bucketName, string objectKey, string uploadId, int partNumber, Stream content, CancellationToken ct = default)
    {
        ObjectKeyRules.Normalize(objectKey);
        if (string.IsNullOrWhiteSpace(bucketName)) throw new BusinessException("存储桶名称无效");
        var dir = PartDir(uploadId);
        if (!Directory.Exists(dir)) throw new BusinessException("分片上传不存在", ApiCodes.NotFound);
        var path = Path.Combine(dir, partNumber.ToString("D6"));
        using var md5 = MD5.Create();
        await using (var file = System.IO.File.Create(path))
        {
            var buffer = new byte[81920];
            int read;
            while ((read = await content.ReadAsync(buffer, ct)) > 0)
            {
                await file.WriteAsync(buffer.AsMemory(0, read), ct);
                md5.TransformBlock(buffer, 0, read, null, 0);
            }
        }

        md5.TransformFinalBlock([], 0, 0);
        return Convert.ToHexString(md5.Hash!).ToLowerInvariant();
    }

    public async Task<string> CompleteMultipartAsync(string bucketName, string objectKey, string uploadId, IReadOnlyList<ObjectPart> parts, CancellationToken ct = default)
    {
        var dir = PartDir(uploadId);
        if (!Directory.Exists(dir)) throw new BusinessException("分片上传不存在", ApiCodes.NotFound);
        if (parts.Count == 0) throw new BusinessException("没有可合并的分片");

        var path = ObjectPath(bucketName, objectKey);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        // 只在同一目录原子发布完整文件，重试时不会把半成品识别为已完成。
        var temp = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            using var hash = IncrementalHash.CreateHash(HashAlgorithmName.MD5);
            var buffer = new byte[65536];
            await using (var output = System.IO.File.Create(temp))
            {
                using var partHash = IncrementalHash.CreateHash(HashAlgorithmName.MD5);
                foreach (var part in parts.OrderBy(p => p.Number))
                {
                    await using var input = System.IO.File.OpenRead(Path.Combine(dir, part.Number.ToString("D6")));
                    int count;
                    while ((count = await input.ReadAsync(buffer, ct)) > 0)
                    {
                        hash.AppendData(buffer, 0, count);
                        partHash.AppendData(buffer, 0, count);
                        await output.WriteAsync(buffer.AsMemory(0, count), ct);
                    }
                    if (!Convert.ToHexString(partHash.GetHashAndReset()).Equals(part.ETag, StringComparison.OrdinalIgnoreCase))
                        throw new BusinessException($"第 {part.Number} 片内容校验失败");
                }
            }
            ct.ThrowIfCancellationRequested();
            System.IO.File.Move(temp, path);
            Directory.Delete(dir, true);
            return Convert.ToHexString(hash.GetHashAndReset()).ToLowerInvariant();
        }
        finally { System.IO.File.Delete(temp); }
    }

    public Task AbortMultipartAsync(string bucketName, string objectKey, string uploadId, CancellationToken ct = default)
    {
        ObjectKeyRules.Normalize(objectKey);
        if (string.IsNullOrWhiteSpace(bucketName)) throw new BusinessException("存储桶名称无效");
        var dir = PartDir(uploadId);
        try { Directory.Delete(dir, true); }
        catch (DirectoryNotFoundException) { }
        return Task.CompletedTask;
    }

    private string PartDir(string uploadId)
    {
        if (!Guid.TryParseExact(uploadId, "N", out var id)) throw new BusinessException("本地分片编号无效");
        return Resolve(_root, ".multipart", id.ToString("N"));
    }

    private string ObjectPath(string bucketName, string objectKey) => Resolve(_root, bucketName, objectKey);

    private static string Resolve(string root, params string[] parts)
    {
        var current = Path.GetFullPath(root);
        foreach (var part in parts)
        {
            var normalized = part.Replace('\\', '/');
            foreach (var segment in normalized.Split('/', StringSplitOptions.RemoveEmptyEntries))
            {
                if (segment is "." or ".." || segment.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0)
                    throw new BusinessException("对象路径无效");
                current = Path.Combine(current, segment);
            }
        }

        var full = Path.GetFullPath(current);
        var rootFull = Path.GetFullPath(root);
        if (!full.StartsWith(rootFull, StringComparison.OrdinalIgnoreCase))
            throw new BusinessException("对象路径无效");
        return full;
    }

    private static async Task<string> HashFileAsync(string path, CancellationToken ct)
    {
        await using var stream = System.IO.File.OpenRead(path);
        var hash = await MD5.HashDataAsync(stream, ct);
        return Convert.ToHexString(hash).ToLowerInvariant();
    }
}
