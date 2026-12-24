using System.Data.Common;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface IAppsInfoRepository : IRepository
{
    Task<AppsInfo?> GetAsync(int id, CancellationToken ct = default);
    Task<AppsInfo?> GetByCodeAsync(string appsCode, CancellationToken ct = default);
    Task<(long total, List<AppsInfo> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default);
    Task<AppsInfo> LockAsync(int id, DbTransaction tx);
    Task<int> NameAreaAsync(DbTransaction tx, AppsInfo row);
    Task InsertAsync(AppsInfo row, DbTransaction tx);
    Task SaveAsync(AppsInfo row, DbTransaction tx, bool created = false);
}
