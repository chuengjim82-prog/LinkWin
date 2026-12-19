using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace LinkWin.Api.Shared.BackgroundJobs;

public interface IRecurringJob
{
    Task RunAsync(int batchSize, CancellationToken ct);
}

public static class RecurringJobRegistration
{
    public static IServiceCollection AddRecurringJob<T>(this IServiceCollection services,
        IConfiguration config, string name, int intervalSeconds, int batchSize = 100)
        where T : class, IRecurringJob
    {
        var section = config.GetSection($"BackgroundJobs:{name}");
        if (!section.GetValue("Enabled", true)) return services;
        var interval = TimeSpan.FromSeconds(Math.Clamp(section.GetValue("IntervalSeconds", intervalSeconds), 1, 86400));
        var size = Math.Clamp(section.GetValue("BatchSize", batchSize), 1, 1000);
        services.AddScoped<T>();
        services.AddHostedService<RecurringWorker<T>>(sp =>
            new RecurringWorker<T>(sp.GetRequiredService<IServiceScopeFactory>(),
                sp.GetRequiredService<ILogger<T>>(), interval, size));
        return services;
    }
}

// Each pass has a fresh DI scope. Wait after completion so slow passes never overlap.
internal sealed class RecurringWorker<T>(IServiceScopeFactory scopes, ILogger<T> logger,
    TimeSpan interval, int batchSize) : BackgroundService where T : class, IRecurringJob
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await Task.Yield();
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                await scope.ServiceProvider.GetRequiredService<T>().RunAsync(batchSize, stoppingToken);
            }
            catch (Exception) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception ex)
            {
                logger.LogError("后台任务 {Job} 本轮失败，错误类型 {Type}", typeof(T).Name, ex.GetBaseException().GetType().Name);
            }
            await Task.Delay(interval, stoppingToken);
        }
    }
}
