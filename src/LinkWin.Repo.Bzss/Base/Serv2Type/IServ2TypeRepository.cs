using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ2TypeRepository : IRepository
{
    Task<Serv2Type?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<Serv2Type> items)> PageAsync(int page, int size, string? keyword, long? servKindId, CancellationToken ct = default);
    Task<long> InsertAsync(Serv2Type entity);
    Task<int> UpdateAsync(Serv2Type entity, Serv2Type? before = null);
    Task<int> SoftDeleteAsync(long id);
}
