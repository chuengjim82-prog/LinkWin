using LinkWin.Api.Shared.BackgroundJobs;
using LinkWin.Repo.File;
using LinkWin.Serv.File;

namespace LinkWin.Api.File.BackgroundServices;

public sealed class FileDeleteJob(IFileRepository repo, IFileService files, ILogger<FileDeleteJob> logger) : IRecurringJob
{
    public async Task RunAsync(int batchSize, CancellationToken ct)
    {
        var ids = await repo.DueDeletesAsync(DateTime.UtcNow, batchSize, ct);
        var completed = 0;
        foreach (var id in ids)
        {
            ct.ThrowIfCancellationRequested();
            try
            {
                if (await files.ProcessDeleteAsync(id, ct)) completed++;
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                logger.LogWarning("删除任务 {FileId} 未完成，错误类型 {Type}", id, ex.GetBaseException().GetType().Name);
            }
        }
        if (ids.Count > 0) logger.LogInformation("扫描到 {Count} 个删除任务，本轮完成 {Done} 个", ids.Count, completed);
    }
}

public sealed class UploadCleanupJob(IUploadRepository repo, IChunkedUploadService uploads, ILogger<UploadCleanupJob> logger)
    : IRecurringJob
{
    public async Task RunAsync(int batchSize, CancellationToken ct)
    {
        var cutoff = DateTime.UtcNow;
        long cursor = 0;
        var completed = 0;
        while (true)
        {
            var sessions = await repo.ExpiredUploadsAsync(cutoff, cursor, batchSize, ct);
            foreach (var session in sessions)
            {
                ct.ThrowIfCancellationRequested();
                cursor = session.Id;
                try
                {
                    if (await uploads.CleanupExpiredAsync(session.SessionKey, cutoff, ct)) completed++;
                }
                catch (Exception ex) when (!ct.IsCancellationRequested)
                {
                    logger.LogWarning("清理上传会话 {Id} 未完成，错误类型 {Type}", session.Id, ex.GetBaseException().GetType().Name);
                }
            }
            if (sessions.Count < batchSize) break;
        }
        if (completed > 0) logger.LogInformation("已清理 {Count} 个过期上传会话", completed);
    }
}
