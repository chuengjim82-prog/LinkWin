using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ4ItemRepository : IRepository
{
    Task<bool> HasCompositionAsync(int id);
    Task<Serv4Item?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv4Item> items)> PageAsync(int page, int size, string? keyword, int? servKindId, CancellationToken ct = default);
    Task<int> InsertAsync(Serv4Item entity);
    Task<int> UpdateAsync(Serv4Item entity, Serv4Item? before = null);
    Task<int> SoftDeleteAsync(int id);
}
