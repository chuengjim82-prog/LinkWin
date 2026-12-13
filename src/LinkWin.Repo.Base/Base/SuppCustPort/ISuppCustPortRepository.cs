using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public interface ISuppCustPortRepository : IRepository
{
    Task<(long total, List<SuppCustPort> items)> PageAsync(int page, int size, string? keyword);
}
