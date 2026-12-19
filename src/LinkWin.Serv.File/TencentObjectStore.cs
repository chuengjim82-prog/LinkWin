using COSXML;
using COSXML.Auth;
using COSXML.CosException;
using COSXML.Model.Object;

namespace LinkWin.Serv.File;

public sealed class TencentObjectStore : IObjectStore
{
    private readonly string _logicalName;
    private readonly string _bucket;
    private readonly string _destination;
    public string Destination(string bucketName) => _destination;
    private readonly CosXmlServer _client;

    public TencentObjectStore(string logicalName, StorageProviderOptions options)
    {
        _logicalName = logicalName;
        _bucket = Require(options.Bucket, "Bucket");
        var region = Require(options.Region, "Region");
        _destination = $"cos|{region}|{_bucket}";
        var config = new CosXmlConfig.Builder()
            .IsHttps(options.EnableHttps)
            .SetRegion(region)
            .Build();
        var credential = new DefaultQCloudCredentialProvider(Require(options.SecretId, "SecretId"), Require(options.SecretKey, "SecretKey"), 600);
        _client = new CosXmlServer(config, credential);
    }

    public Task SaveAsync(string bucketName, string objectKey, Stream content, CancellationToken ct = default) =>
        CloudTransfer.SaveAsync(this, bucketName, objectKey, content, () =>
            Run(bucketName, objectKey, key =>
            {
                _client.PutObject(new PutObjectRequest(_bucket, key, content));
                return "";
            }, ct), ct);

    public Task<Stream> OpenReadAsync(string bucketName, string objectKey, CancellationToken ct = default) =>
        Run<Stream>(bucketName, objectKey, key =>
        {
            // 此版 COS SDK 只提供文件或 byte[] 下载。交给 MVC 释放流时一并删除临时文件。
            var folder = Path.GetTempPath();
            var file = Path.GetRandomFileName();
            var path = Path.Combine(folder, file);
            try
            {
                _client.GetObject(new GetObjectRequest(_bucket, key, folder, file));
                ct.ThrowIfCancellationRequested();
                return new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read, 65536,
                    FileOptions.Asynchronous | FileOptions.SequentialScan | FileOptions.DeleteOnClose);
            }
            catch
            {
                System.IO.File.Delete(path);
                throw;
            }
        }, ct);

    public Task<StoredObject?> InspectAsync(string bucketName, string objectKey, CancellationToken ct = default) =>
        Run<StoredObject?>(bucketName, objectKey, key =>
        {
            try
            {
                var head = _client.HeadObject(new HeadObjectRequest(_bucket, key));
                var size = head.responseHeaders.FirstOrDefault(x =>
                    string.Equals(x.Key, "Content-Length", StringComparison.OrdinalIgnoreCase)).Value?.FirstOrDefault();
                if (!long.TryParse(size, out var length)) throw new BusinessException("无法确认对象大小", ApiCodes.BadGateway);
                return new StoredObject(length, head.eTag ?? "");
            }
            catch (CosServerException ex) when (ex.statusCode == 404) { return null; }
        }, ct);

    public Task<bool> ExistsAsync(string bucketName, string objectKey, CancellationToken ct = default) =>
        Run(bucketName, objectKey, key =>
        {
            try { return _client.DoesObjectExist(new DoesObjectExistRequest(_bucket, key)); }
            catch (CosServerException ex) when (ex.statusCode == 404) { return false; }
        }, ct);

    public Task DeleteAsync(string bucketName, string objectKey, CancellationToken ct = default) =>
        Run(bucketName, objectKey, key =>
        {
            try { _client.DeleteObject(new DeleteObjectRequest(_bucket, key)); }
            catch (CosServerException ex) when (ex.statusCode == 404) { }
            return "";
        }, ct);

    public Task<string> BeginMultipartAsync(string bucketName, string objectKey, CancellationToken ct = default) =>
        Run(bucketName, objectKey, key =>
            _client.InitMultipartUpload(new InitMultipartUploadRequest(_bucket, key)).initMultipartUpload.uploadId, ct);

    public Task<string> SavePartAsync(string bucketName, string objectKey, string uploadId, int partNumber, Stream content, CancellationToken ct = default) =>
        Run(bucketName, objectKey, key =>
        {
            // UploadPartRequest 不支持 Stream。只分配本片所需字节，已具备整片数组时直接复用。
            var size = content.Length - content.Position;
            if (size is <= 0 or > CloudTransfer.MaxPartSize) throw new BusinessException("分片大小无效");
            byte[] bytes;
            if (content is MemoryStream memory && memory.TryGetBuffer(out var segment)
                && segment.Offset == 0 && segment.Array!.Length == size)
                bytes = segment.Array;
            else
            {
                bytes = new byte[(int)size];
                content.ReadExactly(bytes);
            }
            return _client.UploadPart(new UploadPartRequest(_bucket, key, partNumber, uploadId, bytes)).eTag;
        }, ct);

    public Task<string> CompleteMultipartAsync(string bucketName, string objectKey, string uploadId, IReadOnlyList<ObjectPart> parts, CancellationToken ct = default) =>
        Run(bucketName, objectKey, key =>
        {
            var request = new CompleteMultipartUploadRequest(_bucket, key, uploadId);
            foreach (var part in parts.OrderBy(item => item.Number))
                request.SetPartNumberAndETag(part.Number, part.ETag);
            return _client.CompleteMultiUpload(request).completeResult?.eTag ?? "";
        }, ct);

    public Task AbortMultipartAsync(string bucketName, string objectKey, string uploadId, CancellationToken ct = default) =>
        Run(bucketName, objectKey, key =>
        {
            try { _client.AbortMultiUpload(new AbortMultipartUploadRequest(_bucket, key, uploadId)); }
            catch (CosServerException ex) when (ex.statusCode == 404 && ex.errorCode == "NoSuchUpload") { }
            return "";
        }, ct);

    private async Task<T> Run<T>(string bucketName, string objectKey, Func<string, T> call, CancellationToken ct)
    {
        EnsureBucket(bucketName);
        var key = ObjectKeyRules.Normalize(objectKey);
        try
        {
            return await CloudTransfer.RunAsync(() => call(key), ct);
        }
        catch (CosServerException ex) when (ex.statusCode == 404 && typeof(T) == typeof(Stream))
        {
            throw new BusinessException("文件内容不存在", ApiCodes.NotFound);
        }
        catch (BusinessException)
        {
            throw;
        }
        catch (CosServerException ex)
        {
            throw new BusinessException($"腾讯云 COS 操作失败: {Describe(ex)}", ApiCodes.BadGateway);
        }
        catch (CosClientException ex)
        {
            throw new BusinessException($"腾讯云 COS 操作失败: {ex.Message}", ApiCodes.BadGateway);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            throw new BusinessException($"腾讯云 COS 操作失败: {ex.Message}", ApiCodes.BadGateway);
        }
    }

    private static string Describe(CosServerException ex)
    {
        var code = ex.errorCode?.Trim();
        var message = ex.errorMessage?.Trim();
        if (!string.IsNullOrEmpty(code) || !string.IsNullOrEmpty(message))
        {
            var status = ex.statusCode > 0 ? ex.statusCode.ToString() : null;
            return string.Join(" ", new[] { status, code, message }.Where(part => !string.IsNullOrEmpty(part)));
        }

        if (ex.statusCode == 403)
            return "403 没有写入权限。请检查该存储桶的 SecretId、SecretKey，以及密钥是否允许上传对象";
        return ex.statusCode > 0 ? ex.statusCode.ToString() : "未知错误";
    }

    private void EnsureBucket(string bucketName)
    {
        if (!string.Equals(bucketName, _logicalName, StringComparison.OrdinalIgnoreCase))
            throw new BusinessException("存储桶提供方不匹配");
    }

    private string Require(string? value, string field)
    {
        var text = value?.Trim();
        if (string.IsNullOrEmpty(text))
            throw new InvalidOperationException($"存储桶 {_logicalName} 的腾讯云配置缺少 {field}");
        return text;
    }
}
