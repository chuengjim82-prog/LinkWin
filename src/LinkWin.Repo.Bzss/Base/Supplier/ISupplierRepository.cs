using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface ISupplierRepository : IRepository
{
    Task<Supplier?> GetAsync(long id);
    Task<(long total, List<Supplier> items)> PageAsync(int page, int size, string? keyword, long[]? ids = null);
    Task<long> InsertAsync(Supplier entity);
    Task<int> UpdateAsync(Supplier entity, Supplier? before = null);
    Task<int> SoftDeleteAsync(long id);
}
