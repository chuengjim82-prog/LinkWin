using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface ICsReceiverRepository : IRepository
{
    Task<CsReceiver?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<CsReceiver> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<int> InsertAsync(CsReceiver entity);
    Task<int> UpdateAsync(CsReceiver entity, CsReceiver? before = null);
    Task<int> SoftDeleteAsync(int id);
}
