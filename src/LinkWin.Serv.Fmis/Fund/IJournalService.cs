using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Common;
using LinkWin.Service;

namespace LinkWin.Serv.Fmis.Fund;

public interface IJournalService : IService
{
    Task<PagedResult<FinanceEntry>> PageAsync(string kind, int page, int size, string? keyword, CancellationToken ct);
    Task<List<FinanceEntry>> ChoicesAsync(CancellationToken ct);
    Task<int> ExecuteAsync(string kind, FinanceCommand command);
}
