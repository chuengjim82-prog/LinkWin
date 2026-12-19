using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ2TypeViewRepository : IRepository
{
    Task<Serv2TypeView?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<Serv2TypeView> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
}
