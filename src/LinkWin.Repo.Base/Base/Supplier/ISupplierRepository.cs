using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface ISupplierRepository : IRepository
{
    Task<Supplier?> GetAsync(long id);
    Task<(long total, List<Supplier> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(Supplier entity);
    Task<int> UpdateAsync(Supplier entity);
    Task<int> SoftDeleteAsync(long id);
}
