using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ4ItemRepository : IRepository
{
    Task<bool> HasCompositionAsync(long id);
    Task<Serv4Item?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<Serv4Item> items)> PageAsync(int page, int size, string? keyword, long? servKindId, CancellationToken ct = default);
    Task<long> InsertAsync(Serv4Item entity);
    Task<int> UpdateAsync(Serv4Item entity, Serv4Item? before = null);
    Task<int> SoftDeleteAsync(long id);
}
