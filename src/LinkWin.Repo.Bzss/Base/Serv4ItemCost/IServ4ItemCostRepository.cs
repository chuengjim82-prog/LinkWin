using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ4ItemCostRepository : IRepository
{
    Task<Serv4ItemCost?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<Serv4ItemCost> items)> PageAsync(int page, int size, string? keyword, long? servItemId, CancellationToken ct = default);
    Task<long> InsertAsync(Serv4ItemCost entity);
    Task<int> UpdateAsync(Serv4ItemCost entity, Serv4ItemCost? before = null);
    Task<int> SoftDeleteAsync(long id);
}
