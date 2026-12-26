using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Basc;

public partial interface ICompanyRepository : IRepository
{
    Task<Company?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Company> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<int> InsertAsync(Company entity);
    Task<int> UpdateAsync(Company entity, Company? before = null);
    Task<int> SoftDeleteAsync(int id);
}
