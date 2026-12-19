using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ3NameRepository : IRepository, ICatalogRepository<Serv3Name>
{
    Task<Action> ReplacePartsAsync(System.Data.Common.DbTransaction tx, Serv3Name product, int[] ids);
    Task AppendPartsAsync(int productId, int[] ids);
    Task<bool> HasCompositionAsync(int id, System.Data.Common.DbTransaction tx);
    Task<Serv3Name?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv3Name> items)> PageAsync(int page, int size, string? keyword, int? servKindId, CancellationToken ct = default);

}
