using Aliyun.OSS;
using Aliyun.OSS.Common;

namespace LinkWin.Serv.File;

public sealed class AliyunObjectStore : IObjectStore
{
    private readonly string _logicalName;
    private readonly string _bucket;
    private readonly string _destination;
    public string Destination(string bucketName) => _destination;
    private readonly OssClient _client;

    public AliyunObjectStore(string logicalName, StorageProviderOptions options)
    {
        _logicalName = logicalName;
        _bucket = Require(options.Bucket, "Bucket");
        var endpoint = Host(Require(options.Endpoint, "Endpoint"));
        _destination = $"oss|{endpoint}|{_bucket}";
        var config = new ClientConfiguration();
        if (options.EnableHttps) config.Protocol = Protocol.Https;
        _client = new OssClient(endpoint, Require(options.AccessKeyId, "AccessKeyId"), Require(options.AccessKeySecret, "AccessKeySecret"), config);
    }

    public Task SaveAsync(string bucketName, string objectKey, Stream content, CancellationToken ct = default) =>
        CloudTransfer.SaveAsync(this, bucketName, objectKey, content, () =>
            Run(bucketName, objectKey, key =>
            {
                _client.PutObject(_bucket, key, content);
                return "";
            }, ct), ct);

    public Task<Stream> OpenReadAsync(string bucketName, string objectKey, CancellationToken ct = default) =>
        Run(bucketName, objectKey, key =>
        {
            var obj = _client.GetObject(_bucket, key);
            try
            {
                ct.ThrowIfCancellationRequested();
                return obj.Content;
            }
            catch
            {
                obj.Dispose();
                throw;
            }
        }, ct);

    public Task<StoredObject?> InspectAsync(string bucketName, string objectKey, CancellationToken ct = default) =>
        Run<StoredObject?>(bucketName, objectKey, key =>
        {
            try
            {
                var metadata = _client.GetObjectMetadata(_bucket, key);
                return new StoredObject(metadata.ContentLength, metadata.ETag ?? "");
            }
            catch (OssException ex) when (ex.ErrorCode == "NoSuchKey") { return null; }
        }, ct);

    public Task<bool> ExistsAsync(string bucketName, string objectKey, CancellationToken ct = default) =>
        Run(bucketName, objectKey, key =>
        {
            try { return _client.DoesObjectExist(_bucket, key); }
            catch (OssException ex) when (IsMissing(ex)) { return false; }
        }, ct);

    public Task DeleteAsync(string bucketName, string objectKey, CancellationToken ct = default) =>
        Run(bucketName, objectKey, key =>
        {
            try { _client.DeleteObject(_bucket, key); }
            catch (OssException ex) when (IsMissing(ex)) { }
            return "";
        }, ct);

    public Task<string> BeginMultipartAsync(string bucketName, string objectKey, CancellationToken ct = default) =>
        Run(bucketName, objectKey, key =>
            _client.InitiateMultipartUpload(new InitiateMultipartUploadRequest(_bucket, key)).UploadId, ct);

    public Task<string> SavePartAsync(string bucketName, string objectKey, string uploadId, int partNumber, Stream content, CancellationToken ct = default) =>
        Run(bucketName, objectKey, key =>
        {
            var result = _client.UploadPart(new UploadPartRequest(_bucket, key, uploadId)
            {
                InputStream = content,
                PartSize = content.Length - content.Position,
                PartNumber = partNumber
            });
            return result.ETag;
        }, ct);

    public Task<string> CompleteMultipartAsync(string bucketName, string objectKey, string uploadId, IReadOnlyList<ObjectPart> parts, CancellationToken ct = default) =>
        Run(bucketName, objectKey, key =>
        {
            var request = new CompleteMultipartUploadRequest(_bucket, key, uploadId);
            foreach (var part in parts.OrderBy(item => item.Number))
                request.PartETags.Add(new PartETag(part.Number, part.ETag));
            return _client.CompleteMultipartUpload(request).ETag ?? "";
        }, ct);

    public Task AbortMultipartAsync(string bucketName, string objectKey, string uploadId, CancellationToken ct = default) =>
        Run(bucketName, objectKey, key =>
        {
            try { _client.AbortMultipartUpload(new AbortMultipartUploadRequest(_bucket, key, uploadId)); }
            catch (OssException ex) when (ex.ErrorCode == "NoSuchUpload") { }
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
        catch (OssException ex) when (IsMissing(ex) && typeof(T) == typeof(Stream))
        {
            throw new BusinessException("文件内容不存在", ApiCodes.NotFound);
        }
        catch (BusinessException)
        {
            throw;
        }
        catch (OssException ex)
        {
            throw new BusinessException($"阿里云 OSS 操作失败: {ex.ErrorCode} {ex.Message}", ApiCodes.BadGateway);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            throw new BusinessException($"阿里云 OSS 操作失败: {ex.Message}", ApiCodes.BadGateway);
        }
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
            throw new InvalidOperationException($"存储桶 {_logicalName} 的阿里云配置缺少 {field}");
        return text;
    }

    private static string Host(string endpoint)
    {
        var value = endpoint;
        if (value.StartsWith("https://", StringComparison.OrdinalIgnoreCase)) value = value[8..];
        if (value.StartsWith("http://", StringComparison.OrdinalIgnoreCase)) value = value[7..];
        return value.TrimEnd('/');
    }

    private static bool IsMissing(OssException ex) =>
        ex.ErrorCode is "NoSuchKey" or "NoSuchBucket";
}
