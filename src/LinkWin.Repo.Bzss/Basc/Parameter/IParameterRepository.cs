using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repo.Base.Abstractions;

namespace LinkWin.Repo.Bzss.Basc;

public partial interface IParameterRepository : IRepository
{
    Task<Parameter?> GetAsync(long id);
    Task<(long total, List<Parameter> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(Parameter entity);
    Task<int> UpdateAsync(Parameter entity);
    Task<int> SoftDeleteAsync(long id);
}
