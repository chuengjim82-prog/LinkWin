using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ4ItemAttnRepository : IRepository
{
    Task<Serv4ItemAttn?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv4ItemAttn> items)> PageAsync(int page, int size, string? keyword, int? servKindId, int? servItemId, int? servTypeId = null, CancellationToken ct = default);
    Task<List<Serv6Status>> GetStatusesAsync(int[] ids, CancellationToken ct);
    Task<Serv4ItemAttn> LockAsync(int id, DbTransaction tx);
    Task<List<Serv5Attn>> GetDefinitionsAsync(int[] ids, CancellationToken ct);
    Task PersistAsync(Serv4ItemAttn row, DbTransaction tx);
}
