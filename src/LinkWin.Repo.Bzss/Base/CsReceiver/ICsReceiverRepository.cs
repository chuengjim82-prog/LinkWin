using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface ICsReceiverRepository : IRepository
{
    Task<CsReceiver?> GetAsync(long id);
    Task<(long total, List<CsReceiver> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(CsReceiver entity);
    Task<int> UpdateAsync(CsReceiver entity, CsReceiver? before = null);
    Task<int> SoftDeleteAsync(long id);
}
