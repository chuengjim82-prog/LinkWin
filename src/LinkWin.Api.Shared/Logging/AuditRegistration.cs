using FreeSql;
using LinkWin.Repository;
using LinkWin.Repo.Logs;
using LinkWin.Serv.Logs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using System.Data.Common;

namespace LinkWin.Api.Shared.Logging;

public static class AuditRegistration
{
    public static void AddLinkWinLogs(this IServiceCollection services, IConfiguration config, string database)
    {
        var source = new DbConnectionStringBuilder { ConnectionString = config["Db:"+database] ?? "" };
        source.Remove("Initial Catalog");
        source["Database"] = "LinkWinLogs";
        var connection = config["Db:Logs"] ?? source.ConnectionString;
        services.AddKeyedSingleton<IFreeSql>(DbKeys.Logs, (_,_) => new FreeSqlBuilder()
            .UseConnectionString(DataType.SqlServer,connection).UseAutoSyncStructure(false).Build());
        services.AddSingleton<LogRepository>();
        services.AddSingleton<LogService>();
        services.AddSingleton<AuditQueue>();
        services.AddHostedService(sp=>sp.GetRequiredService<AuditQueue>());
        services.Configure<MvcOptions>(o => o.Filters.Add<OperationLogFilter>());
    }
}
