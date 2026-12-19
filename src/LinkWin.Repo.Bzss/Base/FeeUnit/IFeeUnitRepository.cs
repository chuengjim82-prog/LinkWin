using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IFeeUnitRepository : IRepository
{
    Task<FeeUnit?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<FeeUnit> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<long> InsertAsync(FeeUnit entity);
    Task<int> UpdateAsync(FeeUnit entity, FeeUnit? before = null);
    Task<int> SoftDeleteAsync(long id);
}
