using FreeSql;
using Serilog;

namespace LinkWin.Repository;

public static class FreeSqlFactory
{
    public static IFreeSql Create(string connection, string logLabel, bool logSql)
    {
        var fsql = new FreeSqlBuilder()
            .UseConnectionString(DataType.SqlServer, connection)
            .UseAutoSyncStructure(false)
            .Build();

        if (logSql)
        {
            fsql.Aop.CurdAfter += (_, e) =>
                Log.Debug("[{Db}] ({Elapsed}ms) {Sql}", logLabel, e.ElapsedMilliseconds, e.Sql);
        }

        return fsql;
    }
}
