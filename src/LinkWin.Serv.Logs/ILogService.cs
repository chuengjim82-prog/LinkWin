using LinkWin.Core.Dtos;
using LinkWin.Dtos.Logs;
using LinkWin.Ent.Logs;

namespace LinkWin.Serv.Logs;

public interface ILogService
{
    Task<LogDashboard> Dashboard(DashboardQuery query, CancellationToken ct = default);
    Task<PagedResult<LogSummary>> List<T>(LogQuery q, CancellationToken ct = default) where T : LogEntry;
    Task<T> Detail<T>(long id, CancellationToken ct = default) where T : LogEntry;
}
