using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ3NameRepository : IRepository
{
    Task<int> SaveWithPartsAsync(Serv3Name product, Serv3Name? before, int[] ids);
    Task AppendPartsAsync(int productId, int[] ids);
    Task<bool> HasCompositionAsync(int id);
    Task<Serv3Name?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv3Name> items)> PageAsync(int page, int size, string? keyword, int? servKindId, CancellationToken ct = default);
    Task<int> InsertAsync(Serv3Name entity);
    Task<int> UpdateAsync(Serv3Name entity, Serv3Name? before = null);
    Task<int> SoftDeleteAsync(int id);
}
