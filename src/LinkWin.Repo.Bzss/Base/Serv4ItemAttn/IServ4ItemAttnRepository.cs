using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ4ItemAttnRepository : IRepository
{
    Task<Serv4ItemAttn?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv4ItemAttn> items)> PageAsync(int page, int size, string? keyword, int? servItemId, CancellationToken ct = default);
    Task<int> InsertAsync(Serv4ItemAttn entity);
    Task<int> UpdateAsync(Serv4ItemAttn entity, Serv4ItemAttn? before = null);
    Task<int> SoftDeleteAsync(int id);
}
