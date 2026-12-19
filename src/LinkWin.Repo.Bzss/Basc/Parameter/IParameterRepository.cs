using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Basc;

public partial interface IParameterRepository : IRepository
{
    Task<Parameter?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Parameter> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<int> InsertAsync(Parameter entity);
    Task<int> UpdateAsync(Parameter entity, Parameter? before = null);
    Task<int> SoftDeleteAsync(int id);
}
