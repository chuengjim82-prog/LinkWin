using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Basc;

public partial interface ICodexRepository : IRepository
{
    Task<Codex?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Codex> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<int> InsertAsync(Codex entity);
    Task<int> UpdateAsync(Codex entity, Codex? before = null);
    Task<int> SoftDeleteAsync(int id);
}
