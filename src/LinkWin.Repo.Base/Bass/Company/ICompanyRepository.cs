using LinkWin.Ent.Base.Bass;
using LinkWin.Repo.Base.Abstractions;

namespace LinkWin.Repo.Base.Bass;

public partial interface ICompanyRepository : IRepository
{
    Task<Company?> GetAsync(long id);
    Task<(long total, List<Company> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(Company entity);
    Task<int> UpdateAsync(Company entity);
    Task<int> SoftDeleteAsync(long id);
}
