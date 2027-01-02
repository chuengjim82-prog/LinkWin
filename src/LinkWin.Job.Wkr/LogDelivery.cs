using LinkWin.Repo.Base.Jobs;

namespace LinkWin.Job.Wkr;

internal sealed class LogDelivery(JobRepository db, ILogger<LogDelivery> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            foreach (var runs in new[] { true, false })
            {
                try { await db.Flush(runs, ct); }
                catch (Exception ex) when (!ct.IsCancellationRequested)
                {
                    logger.LogError("Log delivery pending retry ({Error})", ex.GetType().Name);
                }
            }
            try { await db.DeliverMessages(ct); }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                logger.LogError("Message delivery pending retry ({Error})", ex.GetType().Name);
            }
            await Task.Delay(10000, ct);
        }
    }
}
