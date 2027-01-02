using System.Data.Common;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repository;

public static class DatabaseServiceCollectionExtensions
{
    public static IServiceCollection AddLinkWinDatabase(this IServiceCollection services,
        IConfiguration config, string dbKey, string? logsSourceKey = null)
    {
        var connection = ResolveConnection(config, dbKey, logsSourceKey);
        // 日志库自身的 SQL 不写入调试日志。
        var logSql = dbKey != DbKeys.Logs && config.GetValue<bool>("Db:LogSql");
        if (dbKey == DbKeys.File)
            services.AddSingleton<IFreeSql>(_ => FreeSqlFactory.Create(connection, dbKey, logSql));
        else
            services.AddKeyedSingleton<IFreeSql>(dbKey, (_, _) => FreeSqlFactory.Create(connection, dbKey, logSql));
        return services;
    }

    public static string ResolveConnection(IConfiguration config, string dbKey, string? logsSourceKey = null)
    {
        var path = dbKey switch
        {
            DbKeys.Base => "Db:Base",
            DbKeys.Bzss => "Db:Bzss",
            DbKeys.Fmis => "Db:Fmis",
            DbKeys.Docs => "Db:Docs",
            DbKeys.File => "Db:File",
            DbKeys.Logs => "Db:Logs",
            _ => throw new ArgumentOutOfRangeException(nameof(dbKey), dbKey, "未配置数据库映射")
        };
        var connection = config[path];
        if (!string.IsNullOrWhiteSpace(connection)) return connection;
        if (dbKey == DbKeys.Logs && logsSourceKey is not null and not DbKeys.Logs)
        {
            var source = new DbConnectionStringBuilder { ConnectionString = ResolveConnection(config, logsSourceKey) };
            source.Remove("Initial Catalog");
            source["Database"] = "LinkWinLogs";
            return source.ConnectionString;
        }
        throw new InvalidOperationException($"缺少 {path} 连接串");
    }
}
