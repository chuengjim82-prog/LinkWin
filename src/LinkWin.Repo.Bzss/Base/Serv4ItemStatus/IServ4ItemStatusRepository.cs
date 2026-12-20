using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ4ItemStatusRepository : IRepository
{
    Task<Serv4ItemStatus?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv4ItemStatus> items)> PageAsync(int page, int size, string? keyword, int? servItemId, CancellationToken ct = default);
    Task<T> RunAsync<T>(Func<DbTransaction, Task<T>> work);
    Task<Serv4ItemStatus?> LockAsync(int id, DbTransaction tx);
    Task<bool> ExistsAsync(Serv4ItemStatus row, DbTransaction tx);
    Task PersistAsync(Serv4ItemStatus row, DbTransaction tx);
    Task<int> SoftDeleteAsync(int id);
}
