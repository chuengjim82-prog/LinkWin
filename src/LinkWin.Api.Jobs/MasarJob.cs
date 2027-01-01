using LinkWin.Serv.Bzss.Order;

namespace LinkWin.Api.Jobs;

internal sealed class MasarJob(IServiceScopeFactory scopes, IConfiguration config, ILogger<MasarJob> logger) : IJob
{
    public string Code => "Order.MasarPoll";
    public string Name => "海运订单 MASAR 自动查询";

    public async Task Execute(Guid run, int size, Progress progress, CancellationToken ct)
    {
        await using var scope = scopes.CreateAsyncScope();
        if (!config.GetValue<bool>("Masar:Enabled") || scope.ServiceProvider.GetService<IMasarClient>() == null)
            throw new InvalidOperationException("MASAR adapter disabled");
        var orders = scope.ServiceProvider.GetRequiredService<ISeaOrderService>();
        foreach (var id in await orders.DueMasar(size, ct))
        {
            ct.ThrowIfCancellationRequested();
            try
            {
                var result = await orders.QueryMasar(id, null, run, ct);
                if (result is not ("Skipped" or "Pending" or "Registered" or "Confirm" or "Stale")) progress.Failed++;
                progress.Processed++;
                if (result is "Unauthorized" or "Unknown" or "Limited") break;
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                progress.Processed++;
                progress.Failed++;
                logger.LogWarning("MASAR operation failed in {RunId} ({Error})", run, ex.GetType().Name);
            }
        }
    }
}
