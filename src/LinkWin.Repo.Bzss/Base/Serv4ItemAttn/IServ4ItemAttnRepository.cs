using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ4ItemAttnRepository : IRepository
{
    Task<Serv4ItemAttn?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<Serv4ItemAttn> items)> PageAsync(int page, int size, string? keyword, long? servItemId, CancellationToken ct = default);
    Task<Serv4ItemAttn> LockAsync(long id, DbTransaction tx);
    Task<int> AreaAsync(Serv4ItemAttn row, DbTransaction tx);
    Task PersistAsync(Serv4ItemAttn row, DbTransaction tx);
}
