using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Basc;

public partial interface IParameterRepository : IRepository
{
    Task<Parameter?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Parameter> items)> PageAsync(int page, int size, string? keyword, int? appsId, CancellationToken ct = default);
    Task<Parameter?> ResolveAsync(string appCode, string paramCode, CancellationToken ct);
    Task ValidateAsync(Parameter row);
    Task<int> InsertAsync(Parameter entity);
    Task SaveAsync(Parameter entity, Parameter before);
}
