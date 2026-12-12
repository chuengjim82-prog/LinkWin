using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface ICsReceiverRepository : IRepository
{
    Task<CsReceiver?> GetAsync(long id);
    Task<(long total, List<CsReceiver> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(CsReceiver entity);
    Task<int> UpdateAsync(CsReceiver entity);
    Task<int> SoftDeleteAsync(long id);
}
