using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface ICustomerRepository : IRepository
{
    Task<Customer?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Customer> items)> PageAsync(int page, int size, string? keyword, int[]? ids = null, CancellationToken ct = default);
    Task<int> InsertAsync(Customer entity);
    Task<int> UpdateAsync(Customer entity, Customer? before = null);
    Task<int> SoftDeleteAsync(int id);
}
