using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Basc;

public partial interface IOptionKindRepository : IRepository
{
    Task<OptionKind?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<OptionKind> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<long> InsertAsync(OptionKind entity);
    Task<int> UpdateAsync(OptionKind entity);
    Task<int> SoftDeleteAsync(long id);
}
