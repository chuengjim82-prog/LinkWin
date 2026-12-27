using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Logs;
using LinkWin.Ent.Logs;
using LinkWin.Repo.Logs;

namespace LinkWin.Serv.Logs;

public sealed class LogService(ILogRepository repo) : ILogService
{
    public Task<LogDashboard> Dashboard(DashboardQuery query, CancellationToken ct = default)
    {
        var zone = DisplayTimeZone.Resolve(query.TimeZone);
        if (query.Start is not { } start || query.End is not { } end || end <= start ||
            TimeZoneInfo.ConvertTime(end, zone).DateTime - TimeZoneInfo.ConvertTime(start, zone).DateTime > TimeSpan.FromDays(31))
            throw new BusinessException("请选择 1 至 31 天的统计范围");
        return repo.Dashboard(start.UtcDateTime, end.UtcDateTime, query.AppsCode, zone, ct);
    }

    public async Task<PagedResult<LogSummary>> List<T>(LogQuery q, CancellationToken ct = default) where T : LogEntry
    {
        var to = q.End?.UtcDateTime ?? DateTime.UtcNow;
        var from = q.Start?.UtcDateTime ?? to.AddDays(-7);
        if (from>=to) throw new BusinessException("结束时间必须晚于开始时间");
        var (total,items) = await repo.List<T>(q,from,to, ct);
        return new PagedResult<LogSummary> { Total=total, Items=items };
    }

    public async Task<T> Detail<T>(long id, CancellationToken ct = default) where T : LogEntry =>
        await repo.Detail<T>(id, ct) ?? throw new BusinessException("日志不存在", ApiCodes.NotFound);
}
