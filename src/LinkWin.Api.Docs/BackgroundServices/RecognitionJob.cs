using System.Text.Json;
using LinkWin.Serv.Docs.OcrAi;
using LinkWin.Api.Shared.BackgroundJobs;
using LinkWin.Repo.Docs.Doc;
using LinkWin.Serv.Docs.Ai;

namespace LinkWin.Api.Docs.BackgroundServices;

public sealed class RecognitionJob(IRecognitionQueue queue, IRecognitionPipeline pipeline,
    CarrierDiscovery carriers, ILogger<RecognitionJob> logger) : IRecurringJob
{
    public async Task RunAsync(int batchSize, CancellationToken ct)
    {
        for (var i = 0; i < batchSize; i++)
        {
            var row = await queue.ClaimAsync(ct);
            if (row == null) return;
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeout.CancelAfter(TimeSpan.FromSeconds(180));
            try
            {
                if (row.AttemptCount > 3) throw new RecognitionException("LeaseExpired");
                await pipeline.ExecuteAsync(row, timeout.Token);
                row.Statusi = 2;
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                var transient = ex is RecognitionException { Retry: true } or HttpRequestException or OperationCanceledException;
                row.Statusi = transient && row.AttemptCount < 3 ? (byte)0 : (byte)3;
                row.ErrorCode = ex switch
                {
                    RecognitionException e => e.Message,
                    OperationCanceledException => "Timeout",
                    HttpRequestException => "NetworkError",
                    JsonException => "InvalidJson",
                    _ => "ProcessingError"
                };
                if (ex is System.ComponentModel.Win32Exception systemError)
                    logger.LogError("识别任务 {Id} 系统错误 {Code}，调用位置 {Stack}",
                        row.Id, systemError.NativeErrorCode, systemError.StackTrace);
                logger.LogWarning("识别任务 {Id} 第 {Attempt} 次处理失败 {Code}", row.Id, row.AttemptCount, row.ErrorCode);
            }
            if (!await queue.FinishAsync(row, row.Statusi == 0 ? 15 * row.AttemptCount : 0, ct))
                logger.LogWarning("任务 {Id} 已失效或租约已变更，忽略本轮结果", row.Id);
            else if (row.Statusi == 2 && row.AttnType == "BL")
            {
                // 发现失败不改变已完成任务，也不重试付费识别。
                try
                {
                    var id = await carriers.DiscoverAsync(row.Id, ct);
                    if (id > 0) logger.LogInformation("识别任务 {Id} 新增待审核船司方案 {ProfileId}", row.Id, id);
                }
                catch (Exception ex) when (!ct.IsCancellationRequested)
                {
                    logger.LogWarning("识别任务 {Id} 自动建船司方案失败 {Error}", row.Id, ex.GetType().Name);
                }
            }
        }
    }
}
