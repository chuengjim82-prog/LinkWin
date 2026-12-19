using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ3NameRepository : IRepository
{
    Task<long> SaveWithPartsAsync(Serv3Name product, Serv3Name? before, long[] ids);
    Task AppendPartsAsync(long productId, long[] ids);
    Task<bool> HasCompositionAsync(long id);
    Task<Serv3Name?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<Serv3Name> items)> PageAsync(int page, int size, string? keyword, long? servKindId, CancellationToken ct = default);
    Task<long> InsertAsync(Serv3Name entity);
    Task<int> UpdateAsync(Serv3Name entity, Serv3Name? before = null);
    Task<int> SoftDeleteAsync(long id);
}
