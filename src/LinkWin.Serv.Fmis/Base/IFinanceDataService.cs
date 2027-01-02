using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Common;
using LinkWin.Service;

namespace LinkWin.Serv.Fmis.Base;

public interface IFinanceDataService : IService
{
    Task<PagedResult<FinanceDataRow>> PageAsync(FinanceDataKind kind, int page, int size, string? keyword, CancellationToken ct);
    Task<List<FinanceDataRow>> ChoicesAsync(FinanceDataKind kind, CancellationToken ct);
    Task<int> SaveAsync(FinanceDataKind kind, FinanceDataRow row);
    Task SyncAsync();
}
