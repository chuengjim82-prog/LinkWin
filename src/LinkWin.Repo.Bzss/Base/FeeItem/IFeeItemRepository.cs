using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IFeeItemRepository : IRepository
{
    Task<FeeItem?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<FeeItem> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<FeeItem> LockAsync(int id, DbTransaction tx);
    Task<int> NameAreaAsync(DbTransaction tx, FeeItem row);
    Task InsertAsync(FeeItem row, DbTransaction tx);
    Task SaveAsync(FeeItem row, DbTransaction tx);
    Task ValidateUnitAsync(int id, DbTransaction tx);
}
