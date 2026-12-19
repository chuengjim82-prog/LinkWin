using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IFeeItemRepository : IRepository
{
    Task<FeeItem?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<FeeItem> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<long> InsertAsync(FeeItem entity);
    Task<int> UpdateAsync(FeeItem entity, FeeItem? before = null);
    Task<int> SoftDeleteAsync(long id);
}
