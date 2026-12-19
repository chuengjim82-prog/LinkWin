using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface ICompanyRepository : IRepository
{
    Task<Company?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Company> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<int> InsertAsync(Company entity);
    Task<int> UpdateAsync(Company entity, Company? before = null);
    Task<int> SoftDeleteAsync(int id);
}
