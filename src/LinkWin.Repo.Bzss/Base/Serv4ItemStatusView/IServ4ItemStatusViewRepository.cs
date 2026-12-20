using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ4ItemStatusViewRepository : IRepository
{
    Task<Serv4ItemStatusView?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv4ItemStatusView> items)> PageAsync(int page, int size, string? keyword, int? servItemId, CancellationToken ct = default);
}
