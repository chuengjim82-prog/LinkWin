using COSXML;
using COSXML.Auth;
using COSXML.CosException;
using COSXML.Model.Object;
using System.Net;

namespace LinkWin.Serv.File;

public sealed class TencentObjectStore : IObjectStore
{
    // GenerateSign 的密钥有效期必须与凭据提供方一致，单次读取签名只保留 60 秒。
    private const int CredentialSeconds = 600;
    private readonly string _logicalName;
    private readonly string _bucket;
    private readonly string _destination;
    public string Destination(string bucketName) => _destination;
    private readonly CosXmlServer _client;
    private static readonly HttpClient SmallDownloads = new(new SocketsHttpHandler
    {
        AllowAutoRedirect = false,
        UseCookies = false,
        PooledConnectionLifetime = TimeSpan.FromMinutes(5)
    });
    private readonly HttpClient _downloads;

    public TencentObjectStore(string logicalName, StorageProviderOptions options)
        : this(logicalName, options, SmallDownloads) { }

    internal TencentObjectStore(string logicalName, StorageProviderOptions options, HttpClient downloads)
    {
        _downloads = downloads;
        _logicalName = logicalName;
        _bucket = Require(options.Bucket, "Bucket");
        var region = Require(options.Region, "Region");
        _destination = $"cos|{region}|{_bucket}";
        var config = new CosXmlConfig.Builder()
            .IsHttps(options.EnableHttps)
            .SetRegion(region)
            .Build();
        var credential = new DefaultQCloudCredentialProvider(Require(options.SecretId, "SecretId"), Require(options.SecretKey, "SecretKey"), CredentialSeconds);
        _client = new CosXmlServer(config, credential);
    }

    public Task SaveAsync(string bucketName, string objectKey, Stream content, CancellationToken ct = default) =>
        CloudTransfer.SaveAsync(this, bucketName, objectKey, content, () =>
            Run(bucketName, objectKey, key =>
            {
                _client.PutObject(new PutObjectRequest(_bucket, key, content));
                return "";
            }, ct), ct);

    public async Task<Stream> OpenSmallReadAsync(string bucketName, string objectKey, int expectedBytes, CancellationToken ct = default)
    {
        EnsureBucket(bucketName);
        if (expectedBytes is <= 0 or > IObjectStore.MaxBufferedDownload)
            throw new BusinessException("文件大小超出内存读取范围");

        // COS SDK 的下载器会将缺少请求标识的 200 当作异常。保留 SDK 签名，服务端按文件记录限量读取。
        var uri = new Uri(_client.GetObjectUrl(_bucket, ObjectKeyRules.Normalize(objectKey)));
        using var request = new HttpRequestMessage(HttpMethod.Get, uri);
        var headers = new Dictionary<string, string> { ["host"] = uri.Host };
        var signature = _client.GenerateSign("GET", uri.AbsolutePath, null, headers, 60, CredentialSeconds);
        if (!request.Headers.TryAddWithoutValidation("Authorization", signature))
            throw new BusinessException("腾讯云 COS 读取请求创建失败", ApiCodes.BadGateway);
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(expectedBytes > CloudTransfer.MaxPartSize ? 25 : 10));
        try
        {
            using var response = await _downloads.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, timeout.Token);
            if (response.StatusCode == HttpStatusCode.NotFound)
                throw new BusinessException("文件内容不存在", ApiCodes.NotFound);
            if (response.StatusCode != HttpStatusCode.OK)
            {
                Serilog.Log.Warning("COS 读取失败，HTTP {Status}，请求 ID {RequestId}", (int)response.StatusCode,
                    response.Headers.TryGetValues("x-cos-request-id", out var ids) ? ids.FirstOrDefault() : null);
                throw new BusinessException($"腾讯云 COS 读取文件失败（HTTP {(int)response.StatusCode}）", ApiCodes.BadGateway);
            }
            if (response.Content.Headers.ContentLength is long length && length != expectedBytes)
                throw new BusinessException("文件内容与记录大小不符", ApiCodes.BadGateway);

            // 无 Content-Length 时同样限制实际读取量，并拒绝截断或超长的内容。
            await using var stream = await response.Content.ReadAsStreamAsync(timeout.Token);
            var bytes = new byte[expectedBytes + 1];
            var count = await stream.ReadAtLeastAsync(bytes, bytes.Length, throwOnEndOfStream: false, timeout.Token);
            if (count != expectedBytes)
                throw new BusinessException("文件内容与记录大小不符", ApiCodes.BadGateway);
            return new MemoryStream(bytes, 0, count, writable: false);
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested)
        {
            throw new BusinessException("腾讯云 COS 读取文件超时", ApiCodes.BadGateway);
        }
        catch (Exception ex) when (ex is HttpRequestException or IOException)
        {
            throw new BusinessException($"腾讯云 COS 读取文件失败（{ex.GetType().Name}）", ApiCodes.BadGateway);
        }
    }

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
