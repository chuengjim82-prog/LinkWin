using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ5AttnRepository : IRepository
{
    Task<Serv5Attn?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv5Attn> items)> PageAsync(int page, int size, string? keyword, int? servKindId, bool? isActived, CancellationToken ct = default);
    Task<Serv5Attn> LockAsync(int id, DbTransaction tx);
    Task<int> AreaAsync(Serv5Attn row, DbTransaction tx);
    Task RequireUnusedAsync(int id, DbTransaction tx);
    Task PersistAsync(Serv5Attn row, DbTransaction tx);
}
