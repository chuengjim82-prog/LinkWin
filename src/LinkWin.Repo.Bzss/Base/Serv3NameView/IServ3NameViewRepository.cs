using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ3NameViewRepository : IRepository
{
    Task<Serv3NameView?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<Serv3NameView> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
}
