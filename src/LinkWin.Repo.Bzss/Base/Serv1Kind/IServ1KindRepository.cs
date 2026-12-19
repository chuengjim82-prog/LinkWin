using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ1KindRepository : IRepository
{
    Task<bool> HasChildrenAsync(long id);
    Task<Serv1Kind?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<Serv1Kind> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<long> InsertAsync(Serv1Kind entity);
    Task<int> UpdateAsync(Serv1Kind entity, Serv1Kind? before = null);
    Task<int> SoftDeleteAsync(long id);
}
