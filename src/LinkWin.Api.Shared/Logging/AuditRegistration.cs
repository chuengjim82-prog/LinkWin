using LinkWin.Repository;
using LinkWin.Repo.Logs;
using LinkWin.Serv.Logs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Api.Shared.Logging;

public static class AuditRegistration
{
    public static void AddLinkWinLogs(this IServiceCollection services, IConfiguration config, string sourceKey)
    {
        services.AddLinkWinDatabase(config, DbKeys.Logs, sourceKey);
        services.AddSingleton<ILogRepository, LogRepository>();
        services.AddSingleton<ILogService, LogService>();
        services.AddSingleton<AuditQueue>();
        services.AddHostedService(sp=>sp.GetRequiredService<AuditQueue>());
        services.Configure<MvcOptions>(o => o.Filters.Add<OperationLogFilter>());
    }
}
