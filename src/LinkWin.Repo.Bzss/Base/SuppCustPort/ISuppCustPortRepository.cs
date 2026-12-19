using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public interface ISuppCustPortRepository : IRepository
{
    Task<(long total, List<SuppCustPort> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
}
