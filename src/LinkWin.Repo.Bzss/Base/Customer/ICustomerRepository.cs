using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface ICustomerRepository : IRepository
{
    Task<Customer?> GetAsync(long id);
    Task<(long total, List<Customer> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(Customer entity);
    Task<int> UpdateAsync(Customer entity);
    Task<int> SoftDeleteAsync(long id);
}
