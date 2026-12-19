using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ4ItemAttnRepository : IRepository
{
    Task<Serv4ItemAttn?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<Serv4ItemAttn> items)> PageAsync(int page, int size, string? keyword, long? servItemId, CancellationToken ct = default);
    Task<long> InsertAsync(Serv4ItemAttn entity);
    Task<int> UpdateAsync(Serv4ItemAttn entity, Serv4ItemAttn? before = null);
    Task<int> SoftDeleteAsync(long id);
}
