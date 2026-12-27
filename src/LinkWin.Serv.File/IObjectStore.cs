namespace LinkWin.Serv.File;

public interface IObjectStore
{
    // Non-secret destination identity. A retry must never silently switch to another store.
    string Destination(string bucketName);

    Task SaveAsync(string bucketName, string objectKey, Stream content, CancellationToken ct = default);
    Task<Stream> OpenReadAsync(string bucketName, string objectKey, CancellationToken ct = default);
    // 已知大小的小文件可直接读入内存。支持直接返回流的存储保持原有实现。
    Task<Stream> OpenSmallReadAsync(string bucketName, string objectKey, int expectedBytes, CancellationToken ct = default) =>
        OpenReadAsync(bucketName, objectKey, ct);
    Task<StoredObject?> InspectAsync(string bucketName, string objectKey, CancellationToken ct = default);
    Task<bool> ExistsAsync(string bucketName, string objectKey, CancellationToken ct = default);
    Task DeleteAsync(string bucketName, string objectKey, CancellationToken ct = default);
    Task<string> BeginMultipartAsync(string bucketName, string objectKey, CancellationToken ct = default);
    Task<string> SavePartAsync(string bucketName, string objectKey, string uploadId, int partNumber, Stream content, CancellationToken ct = default);
    Task<string> CompleteMultipartAsync(string bucketName, string objectKey, string uploadId, IReadOnlyList<ObjectPart> parts, CancellationToken ct = default);
    Task AbortMultipartAsync(string bucketName, string objectKey, string uploadId, CancellationToken ct = default);
}
