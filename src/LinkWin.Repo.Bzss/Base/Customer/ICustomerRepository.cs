using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface ICustomerRepository : IRepository
{
    Task<Customer?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<Customer> items)> PageAsync(int page, int size, string? keyword, long[]? ids = null, CancellationToken ct = default);
    Task<long> InsertAsync(Customer entity);
    Task<int> UpdateAsync(Customer entity, Customer? before = null);
    Task<int> SoftDeleteAsync(long id);
}
