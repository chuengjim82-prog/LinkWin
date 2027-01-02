using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Common;
using LinkWin.Repository;

namespace LinkWin.Repo.Fmis.Fund;

public interface IJournalRepository : IRepository
{
    Task<PagedResult<FinanceEntry>> PageAsync(string kind, int page, int size, string? keyword, CancellationToken ct);
    Task<List<FinanceEntry>> ChoicesAsync(CancellationToken ct);
    Task<int> ExecuteAsync(string kind, FinanceCommand command);
}
