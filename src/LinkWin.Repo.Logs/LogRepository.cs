using FreeSql;
using Microsoft.Data.SqlClient;
using LinkWin.Dtos.Logs;
using LinkWin.Core.Localization;
using LinkWin.Ent.Logs;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Logs;

public sealed class LogRepository([FromKeyedServices(DbKeys.Logs)] IFreeSql db) : ILogRepository
{
    private const string LoginAttempts = " AND LoginType IN ('LoginSuccess','LoginFail')";

    // 按当地钟面分桶，筛选始终保留 UTC 范围以便使用 CreateTime 索引。
    private static string HourExpression(bool fixedOffset) => fixedOffset
        ? "DATEDIFF(hour, @wallStart, DATEADD(minute, @offsetMinutes, CreateTime))"
        : "DATEDIFF(hour, @wallStart, CONVERT(datetime2, CreateTime AT TIME ZONE 'UTC' AT TIME ZONE @zoneId))";

    private static string WindowsId(TimeZoneInfo zone) =>
        TimeZoneInfo.TryConvertIanaIdToWindowsId(zone.Id, out var windows) ? windows : zone.Id;

    public async Task<LogDashboard> Dashboard(DateTime from, DateTime to, string? appsCode, TimeZoneInfo zone, CancellationToken ct = default)
    {
        var where = "WHERE CreateTime >= @fromTime AND CreateTime < @toTime";
        if (!string.IsNullOrWhiteSpace(appsCode)) where += " AND AppsCode=@apps";
        var wallStart = TimeZoneInfo.ConvertTimeFromUtc(from, zone);
        var wallEnd = TimeZoneInfo.ConvertTimeFromUtc(to, zone);
        var offset = zone.GetUtcOffset(from);
        var args = new { fromTime = from, toTime = to, apps = appsCode, wallStart,
            offsetMinutes = (int)offset.TotalMinutes, zoneId = WindowsId(zone) };
        var hour = HourExpression(offset == zone.GetUtcOffset(to) && offset == zone.GetUtcOffset(from + (to - from) / 2));
        var bucket = (wallEnd - wallStart).TotalDays <= 1 ? hour : $"({hour} / 24) * 24";
        var buckets = await db.Ado.QueryAsync<LogBucket>($"""
            SELECT 'login' Kind, {hour} HourOffset, NULL Label, NULL ChangeType, COUNT_BIG(*) Total
            FROM dbo.tb_Logs_Login {where}{LoginAttempts} GROUP BY {hour}
            UNION ALL
            SELECT 'access', {bucket}, AppsCode, NULL, COUNT_BIG(*)
            FROM dbo.tb_Logs_Access {where} GROUP BY {bucket}, AppsCode
            UNION ALL
            SELECT 'operation', {bucket}, ModuleName, NULL, COUNT_BIG(*)
            FROM dbo.tb_Logs_Operation {where} GROUP BY {bucket}, ModuleName
            UNION ALL
            SELECT 'exception', {bucket}, ExceptionType, NULL, COUNT_BIG(*)
            FROM dbo.tb_Logs_Exception {where} GROUP BY {bucket}, ExceptionType
            UNION ALL
            SELECT 'data-change', {bucket}, TableName, ChangeType, COUNT_BIG(*)
            FROM dbo.tb_Logs_DataChange {where} GROUP BY {bucket}, TableName, ChangeType
            """, args, ct);
        var recent = await db.Ado.QueryAsync<LogSummary>($"""
            SELECT TOP (6) Id, CreateTime, AppsCode, AppsName, TraceId, ExceptionType Category, RequestPath Source
            FROM dbo.tb_Logs_Exception {where} ORDER BY CreateTime DESC, Id DESC
            """, args, ct);
        foreach (var row in recent) row.CreateTime = DateTime.SpecifyKind(row.CreateTime, DateTimeKind.Utc);
        return new(buckets, recent);
    }

    // FreeSql may wrap the original SQL Server exception. Only split data errors,
    // never connection failures, timeouts, deadlocks or missing tables.
    public static bool IsDataError(Exception error) =>
        error.GetBaseException() is SqlException sql && sql.Errors.Cast<SqlError>().Any(e =>
            e.Number is 245 or 515 or 547 or 241 or 242 or 2628 or 8114 or 8115 or 8152);

    public Task SaveAsync(IReadOnlyList<LogEntry> group, CancellationToken ct) =>
        group[0] switch
        {
            LoginLog => Insert(group.Cast<LoginLog>().ToList(), ct),
            AccessLog => Insert(group.Cast<AccessLog>().ToList(), ct),
            OperationLog => Insert(group.Cast<OperationLog>().ToList(), ct),
            ExceptionLog => Insert(group.Cast<ExceptionLog>().ToList(), ct),
            DataChangeLog => Insert(group.Cast<DataChangeLog>().ToList(), ct),
            _ => throw new ArgumentException("Unsupported log type")
        };

    private async Task Insert<T>(List<T> batch, CancellationToken ct) where T : LogEntry
    {
        var ids = batch.Select(x => x.EventId).ToArray();
        var existing = await db.Select<T>().Where(x => ids.Contains(x.EventId)).ToListAsync(x => x.EventId, ct);
        var pending = batch.Where(row => !existing.Contains(row.EventId)).DistinctBy(row => row.EventId).ToList();
        if (pending.Count > 0) await db.Insert(pending).ExecuteAffrowsAsync(ct);
    }

    public async Task<T?> Detail<T>(long id, CancellationToken ct = default) where T : LogEntry =>
        await db.Select<T>().Where(x => x.Id == id).FirstAsync(ct);

    public async Task<(long Total, List<LogSummary> Items)> List<T>(LogQuery q, DateTime from, DateTime to, CancellationToken ct = default) where T : LogEntry
    {
        // All identifiers come from the fixed mapping; request values are parameters.
        var (table, category, summary, source, result) = typeof(T).Name switch
        {
            nameof(AccessLog) => ("Access","RequestMethod","RequestPath","ServiceName","IsSuccess, StatusCode, ElapsedMs"),
            nameof(OperationLog) => ("Operation","OperationType","OperationName","ModuleName","IsSuccess"),
            nameof(LoginLog) => ("Login","LoginType","FailReason","BrowserName","IsSuccess"),
            nameof(ExceptionLog) => ("Exception","ExceptionType","ExceptionMessage","RequestPath","CAST(0 AS bit) IsSuccess"),
            nameof(DataChangeLog) => ("DataChange","ChangeType","TableName","DatabaseName","CAST(NULL AS bit) IsSuccess"),
            _ => throw new ArgumentException("Unsupported log type")
        };
        var where = $"FROM dbo.tb_Logs_{table} WHERE CreateTime >= @fromTime AND CreateTime < @toTime";
        if (!string.IsNullOrWhiteSpace(q.AppsCode)) where += " AND AppsCode=@apps";
        if (table == "Login" && q.LoginOnly) where += LoginAttempts;
        var zone = q.LoginSlot.HasValue ? DisplayTimeZone.Resolve(q.TimeZone) : TimeZoneInfo.Utc;
        if (table == "Login" && q.LoginSlot.HasValue)
            where += $" AND {HourExpression(false)} % 168 = @slot";
        if (!string.IsNullOrWhiteSpace(q.TraceId)) where += " AND TraceId=@trace";
        if (q.UserId.HasValue) where += " AND UserId=@uid";
        if (!string.IsNullOrWhiteSpace(q.UserName)) where += " AND (CHARINDEX(@account,UserName)>0 OR CHARINDEX(@account,NickName)>0)";
        if (!string.IsNullOrWhiteSpace(q.Keyword))
            where += $" AND (CHARINDEX(@kw,{category})>0 OR CHARINDEX(@kw,{summary})>0 OR CHARINDEX(@kw,{source})>0 OR CHARINDEX(@kw,ClientIp)>0 OR CHARINDEX(@kw,ServiceName)>0)";
        if (q.IsSuccess.HasValue && table is "Login" or "Operation" or "Access") where += " AND IsSuccess=@success";
        if (table=="Access" && !string.IsNullOrWhiteSpace(q.RequestMethod)) where += " AND RequestMethod=@method";
        var args = new { fromTime=from, toTime=to, apps=q.AppsCode, trace=q.TraceId, uid=q.UserId, slot=q.LoginSlot,
            wallStart = TimeZoneInfo.ConvertTimeFromUtc(from, zone), zoneId = WindowsId(zone),
            account=q.UserName, kw=q.Keyword, success=q.IsSuccess, method=q.RequestMethod, skip=(q.Page-1)*q.Size, take=q.Size };
        var total = Convert.ToInt64(await db.Ado.ExecuteScalarAsync("SELECT COUNT_BIG(*) "+where,args, ct));
        var rows = await db.Ado.QueryAsync<LogSummary>($"""
            SELECT Id,CreateTime,TraceId,AppsCode,AppsName,UserName,NickName,ServiceName,ClientIp,
                {category} Category, {summary} Summary, {source} Source, {result}
            {where} ORDER BY CreateTime DESC,Id DESC OFFSET @skip ROWS FETCH NEXT @take ROWS ONLY
            """,args, ct);
        foreach (var row in rows) row.CreateTime=DateTime.SpecifyKind(row.CreateTime,DateTimeKind.Utc);
        return (total,rows);
    }
}
