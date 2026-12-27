using LinkWin.Dtos.Logs;
using LinkWin.Ent.Logs;

namespace LinkWin.Repo.Logs;

public interface ILogRepository
{
    Task<LogDashboard> Dashboard(DateTime from, DateTime to, string? appsCode, TimeZoneInfo zone, CancellationToken ct = default);
    Task SaveAsync(IReadOnlyList<LogEntry> group, CancellationToken ct);
    Task<T?> Detail<T>(long id, CancellationToken ct = default) where T : LogEntry;
    Task<(long Total, List<LogSummary> Items)> List<T>(LogQuery q, DateTime from, DateTime to, CancellationToken ct = default)
        where T : LogEntry;
}
