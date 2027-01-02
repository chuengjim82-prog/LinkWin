using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Common;
using LinkWin.Repository;

namespace LinkWin.Repo.Fmis.Base;

public interface IFinanceDataRepository : IRepository
{
    Task<PagedResult<FinanceDataRow>> PageAsync(FinanceDataKind kind, int page, int size, string? keyword, CancellationToken ct);
    Task<List<FinanceDataRow>> ChoicesAsync(FinanceDataKind kind, CancellationToken ct);
    Task<int> SaveAsync(FinanceDataKind kind, FinanceDataRow row);
    Task SyncAsync();
    Task<int> LockNameAsync(FinanceDataRow row, System.Data.Common.DbTransaction tx);
    Task<int> SaveItemAsync(FinanceDataRow row, string chinese, System.Data.Common.DbTransaction tx);
}
