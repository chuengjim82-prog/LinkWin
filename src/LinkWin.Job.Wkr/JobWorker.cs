using LinkWin.Repo.Base.Jobs;

namespace LinkWin.Job.Wkr;

internal interface IJob
{
    string Code { get; }
    string Name { get; }
    Task Execute(Guid run, int size, Progress progress, CancellationToken ct);
}

internal sealed class Progress
{
    public int Processed;
    public int Failed;
}

internal sealed class JobWorker(JobRepository db, IConfiguration config, IEnumerable<IJob> jobs,
    ILogger<JobWorker> logger) : BackgroundService
{
    readonly string worker = $"{config["Jobs:ServiceName"]}/{Environment.MachineName}-{Guid.NewGuid():N}";

    protected override Task ExecuteAsync(CancellationToken ct) =>
        Task.WhenAll(jobs.Select(job => Schedule(job, ct)));

    async Task Schedule(IJob job, CancellationToken ct)
    {
        var env = config["Jobs:EnvCode"]!;
        while (!ct.IsCancellationRequested)
        {
            try
            {
                await db.Sync(env, job.Code, job.Name, ct);
                await db.Recover(env, ct);
                var run = Guid.NewGuid();
                if (await db.Claim(env, job.Code, run, worker, ct) is { } options)
                    await Run(job, run, options.Size, options.Timeout, ct);
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                logger.LogError("Scheduling {Code} failed ({Error})", job.Code, ex.GetType().Name);
            }
            await Task.Delay(5000, ct);
        }
    }

    async Task Run(IJob job, Guid run, int size, int timeout, CancellationToken stop)
    {
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(stop);
        limit.CancelAfter(TimeSpan.FromSeconds(timeout));
        var progress = new Progress();
        var heartbeat = Renew();
        var result = 1;
        string? reason = null;
        try
        {
            await job.Execute(run, size, progress, limit.Token);
            limit.Token.ThrowIfCancellationRequested();
            if (progress.Failed > 0) result = progress.Processed == progress.Failed ? 3 : 2;
        }
        catch (OperationCanceledException) { result = stop.IsCancellationRequested ? 5 : 4; }
        catch (Exception ex)
        {
            result = 3;
            reason = ex is InvalidOperationException { Message: "MASAR adapter disabled" } ? "MASAR adapter disabled" : ex.GetType().Name;
            logger.LogError("Run {RunId} failed ({Error})", run, ex.GetType().Name);
        }
        finally
        {
            limit.Cancel();
            if (await heartbeat)
                await db.Finish(run, worker, result, progress.Processed, progress.Failed,
                    reason ?? $"Processed={progress.Processed}, Failed={progress.Failed}");
        }

        async Task<bool> Renew()
        {
            try
            {
                while (true)
                {
                    await Task.Delay(15000, limit.Token);
                    if (!await db.Renew(run, worker, limit.Token)) break;
                }
            }
            catch (OperationCanceledException) when (limit.IsCancellationRequested) { return true; }
            catch (Exception) { logger.LogWarning("Lease renewal failed for {RunId}", run); }
            limit.Cancel();
            return false;
        }
    }
}
