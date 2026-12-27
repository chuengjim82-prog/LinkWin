using System.Data.Common;
using LinkWin.Ent.Bzss.Base;

namespace LinkWin.Repo.Bzss.Base;

public interface ICatalogRepository<T> where T : CatalogRow, new()
{
    Task<T> LockAsync(int id, DbTransaction tx);
    Task<int> AreaAsync(T row, DbTransaction tx);
    Task PersistAsync(T row, DbTransaction tx);
}
