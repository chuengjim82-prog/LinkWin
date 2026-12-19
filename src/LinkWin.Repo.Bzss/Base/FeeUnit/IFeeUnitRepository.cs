using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IFeeUnitRepository : IRepository
{
    Task<FeeUnit?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<FeeUnit> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<FeeUnit> LockAsync(int id, DbTransaction tx);
    Task<int> NameAreaAsync(DbTransaction tx, FeeUnit row);
    Task InsertAsync(FeeUnit row, DbTransaction tx);
    Task SaveAsync(FeeUnit row, DbTransaction tx);
    Task EnsureEmptyAsync(int id, DbTransaction tx);
}
