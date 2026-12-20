using System.Data.Common;
using LinkWin.Ent.Bzss.Order;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Order;

public interface IDefStatusRepository : IRepository
{
    Task<DefStatus?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<DefStatus> items)> PageAsync(int page, int size, string? keyword, byte? statusLevel, CancellationToken ct = default);
    Task<DefStatus> LockAsync(int id, DbTransaction tx);
    Task<int> NameAreaAsync(DbTransaction tx, DefStatus row);
    Task InsertAsync(DefStatus row, DbTransaction tx);
    Task SaveAsync(DefStatus row, DbTransaction tx);
    Task ValidateAsync(DefStatus row, DbTransaction tx);
    Task EnsureEmptyAsync(DefStatus row, DbTransaction tx);
}
