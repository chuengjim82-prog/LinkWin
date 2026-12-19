using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ1KindRepository : IRepository, ICatalogRepository<Serv1Kind>
{
    Task<bool> HasChildrenAsync(int id, System.Data.Common.DbTransaction tx);
    Task<Serv1Kind?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv1Kind> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);

}
