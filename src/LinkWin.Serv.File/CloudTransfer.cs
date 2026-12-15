namespace LinkWin.Serv.File;

internal static class CloudTransfer
{
    public const int MaxPartSize = 8 * 1024 * 1024;
    private static readonly SemaphoreSlim Workers = new(8, 8);
    private static readonly SemaphoreSlim LargeUploads = new(4, 4);

    // 同步 SDK 必须执行完才能归还源流，取消排队不能提前释放正在使用的缓冲区。
    internal static async Task<T> RunAsync<T>(Func<T> operation, CancellationToken ct)
    {
        await Workers.WaitAsync(ct);
        try { return await Task.Run(operation, ct); }
        finally { Workers.Release(); }
    }

    // 兼容普通上传入口。大文件和未知长度的输入按固定大小分片，避免整文件驻留内存。
    public static async Task SaveAsync(IObjectStore store, string bucket, string key, Stream content,
        Func<Task> put, CancellationToken ct)
    {
        if (content.CanSeek && content.Position == 0 && content.Length <= MaxPartSize)
        {
            await put();
            return;
        }

        await LargeUploads.WaitAsync(ct);
        try
        {
            var buffer = new byte[4 * 1024 * 1024];
            var parts = new List<ObjectPart>();
            var uploadId = await store.BeginMultipartAsync(bucket, key, ct);
            try
            {
                while (true)
                {
                    var count = await content.ReadAtLeastAsync(buffer, buffer.Length, false, ct);
                    if (count == 0) break;
                    var number = parts.Count + 1;
                    using var part = new MemoryStream(buffer, 0, count, false, true);
                    var tag = await store.SavePartAsync(bucket, key, uploadId, number, part, ct);
                    parts.Add(new ObjectPart(number, tag));
                    if (count < buffer.Length) break;
                }
                if (parts.Count == 0) throw new BusinessException("上传的文件不能为空");
                await store.CompleteMultipartAsync(bucket, key, uploadId, parts, ct);
            }
            catch
            {
                try { await store.AbortMultipartAsync(bucket, key, uploadId, CancellationToken.None); }
                catch (Exception ex) { Serilog.Log.Warning("清理临时分片失败: {Type}", ex.GetType().Name); }
                throw;
            }
        }
        finally { LargeUploads.Release(); }
    }
}
