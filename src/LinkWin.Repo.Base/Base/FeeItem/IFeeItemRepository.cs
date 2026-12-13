using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface IFeeItemRepository : IRepository
{
    Task<FeeItem?> GetAsync(long id);
    Task<(long total, List<FeeItem> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(FeeItem entity);
    Task<int> UpdateAsync(FeeItem entity);
    Task<int> SoftDeleteAsync(long id);
}
