using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ2TypeRepository : IRepository, ICatalogRepository<Serv2Type>
{
    Task<Serv2Type?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv2Type> items)> PageAsync(int page, int size, string? keyword, int? servKindId, CancellationToken ct = default);
    Task RequireUnusedAsync(int id, System.Data.Common.DbTransaction tx);
    Task RequireNoOrdersAsync(int id, System.Data.Common.DbTransaction tx);
}
