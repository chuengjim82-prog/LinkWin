using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ4ItemCostViewRepository : IRepository
{
    Task<Serv4ItemCostView?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<Serv4ItemCostView> items)> PageAsync(int page, int size, string? keyword, long? servItemId, CancellationToken ct = default);
}
