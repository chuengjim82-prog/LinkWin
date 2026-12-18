using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IFeeUnitRepository : IRepository
{
    Task<FeeUnit?> GetAsync(long id);
    Task<(long total, List<FeeUnit> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(FeeUnit entity);
    Task<int> UpdateAsync(FeeUnit entity, FeeUnit? before = null);
    Task<int> SoftDeleteAsync(long id);
}
