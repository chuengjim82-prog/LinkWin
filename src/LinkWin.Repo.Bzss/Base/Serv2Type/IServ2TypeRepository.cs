using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ2TypeRepository : IRepository
{
    Task<Serv2Type?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv2Type> items)> PageAsync(int page, int size, string? keyword, int? servKindId, CancellationToken ct = default);
    Task<int> InsertAsync(Serv2Type entity);
    Task<int> UpdateAsync(Serv2Type entity, Serv2Type? before = null);
    Task<int> SoftDeleteAsync(int id);
}
