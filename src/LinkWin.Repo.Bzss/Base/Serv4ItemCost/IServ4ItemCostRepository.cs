using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ4ItemCostRepository : IRepository
{
    Task<List<Serv4ItemCost>> InsertBatchAsync(int kindId, int serviceId, int payType, int[] feeIds, int? servStatusId = null);
    Task<Serv4ItemCost?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv4ItemCost> items)> PageAsync(int page, int size, string? keyword, int? servKindId, int? servItemId, CancellationToken ct = default);
    Task<int> InsertAsync(Serv4ItemCost entity);
    Task<int> UpdateAsync(Serv4ItemCost entity, Serv4ItemCost? before = null);
    Task<int> SoftDeleteAsync(int id);
}
