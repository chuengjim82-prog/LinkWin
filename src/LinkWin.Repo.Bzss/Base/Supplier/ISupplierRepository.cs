using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface ISupplierRepository : IRepository
{
    Task<Supplier?> GetAsync(long id);
    Task<(long total, List<Supplier> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(Supplier entity);
    Task<int> UpdateAsync(Supplier entity);
    Task<int> SoftDeleteAsync(long id);
}
